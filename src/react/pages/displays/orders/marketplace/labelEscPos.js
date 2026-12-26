import { PDFDocument } from 'pdf-lib'

import {
  THERMAL_80MM_WIDTH_DOTS,
  grayPagesToEscPos,
} from '@controleonline/ui-common/src/react/print/escpos'

import { keepLabelPages, mergeLabels } from './labelPrint'

/**
 * Mercado Livre labels (10x15 cm PDF) on an 80 mm ESC/POS thermal printer (app-community#2164).
 *
 * The PDF is rendered at 2x the paper width, the white margin is trimmed, the page is scaled to the
 * printable width (576 dots = 72 mm at 203 dpi) and sent as a 1 bit raster image. A 100 mm label
 * that is shown whole would shrink to ~72%; trimming the margin keeps the barcode modules larger
 * than that (see docs/thermal-label-80mm.md for the measured result).
 */
export const RENDER_OVERSAMPLING = 2

let pdfJsPromise = null

// pdf.js is only needed here, so it loads on demand (the web bundle keeps it out of the main chunk).
const loadPdfJs = () => {
  if (!pdfJsPromise) {
    pdfJsPromise = Promise.all([
      import('pdfjs-dist/legacy/build/pdf'),
      // Registers the worker in the main thread (window.pdfjsWorker): no separate worker file to serve.
      import('pdfjs-dist/legacy/build/pdf.worker.entry'),
    ]).then(([pdfJs]) => pdfJs.default || pdfJs)
  }
  return pdfJsPromise
}

/** RGBA -> luma over white, so transparent PDF backgrounds do not turn black. */
export const rgbaToGray = (rgba, width, height) => {
  const gray = new Uint8Array(width * height)
  for (let index = 0; index < gray.length; index += 1) {
    const offset = index * 4
    const alpha = rgba[offset + 3] / 255
    const luma = 0.299 * rgba[offset] + 0.587 * rgba[offset + 1] + 0.114 * rgba[offset + 2]
    gray[index] = Math.round(luma * alpha + 255 * (1 - alpha))
  }
  return gray
}

const createDomCanvas = (width, height) => {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}

/**
 * Renders every page of a PDF to a gray bitmap `{gray, width, height}`.
 * `createCanvas(width, height)` and `canvasFactory` are injectable so the pipeline also runs in node tests.
 */
export const renderPdfPagesToGray = async (
  pdfBytes,
  { targetWidth = THERMAL_80MM_WIDTH_DOTS, createCanvas = createDomCanvas, pdfJs = null, canvasFactory = null, documentOptions = {} } = {},
) => {
  const pdfjs = pdfJs || (await loadPdfJs())
  const document_ = await pdfjs.getDocument({
    data: pdfBytes,
    useSystemFonts: true,
    ...documentOptions,
    ...(canvasFactory ? { canvasFactory } : {}),
  }).promise
  const pages = []

  try {
    for (let number = 1; number <= document_.numPages; number += 1) {
      const page = await document_.getPage(number)
      const base = page.getViewport({ scale: 1 })
      const viewport = page.getViewport({ scale: (targetWidth * RENDER_OVERSAMPLING) / base.width })
      const width = Math.ceil(viewport.width)
      const height = Math.ceil(viewport.height)
      const canvas = createCanvas(width, height)
      const context = canvas.getContext('2d')

      context.fillStyle = '#ffffff'
      context.fillRect(0, 0, width, height)
      await page.render({ canvasContext: context, viewport, canvas }).promise

      pages.push({ gray: rgbaToGray(context.getImageData(0, 0, width, height).data, width, height), width, height })
      page.cleanup()
    }
  } finally {
    await document_.destroy()
  }

  return pages
}

/**
 * Label documents (`[{content_base64, label_pages}]` from the API) -> one ESC/POS job per label page,
 * so a long batch never goes out as a single huge request.
 */
export const buildThermalLabelJobs = async (documents, options = {}) => {
  const { widthDots = THERMAL_80MM_WIDTH_DOTS, ...renderOptions } = options
  const sources = await Promise.all(
    (Array.isArray(documents) ? documents : [])
      .filter(document => document?.content_base64)
      .map(async document =>
        keepLabelPages(await PDFDocument.load(String(document.content_base64)), document.label_pages),
      ),
  )
  if (!sources.length) return []

  const pages = await renderPdfPagesToGray(await mergeLabels(sources), { targetWidth: widthDots, ...renderOptions })

  return pages.map(page => grayPagesToEscPos([page], { widthDots, feed: 3, cutEachPage: true }))
}
