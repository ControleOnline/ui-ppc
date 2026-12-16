import { Platform } from 'react-native'
import { PDFDocument } from 'pdf-lib'

import { LABEL_LAYOUT_A4 } from './marketplaceShipmentsApi'

const POINTS_PER_MM = 72 / 25.4
const A4_WIDTH = 210 * POINTS_PER_MM
const A4_HEIGHT = 297 * POINTS_PER_MM
const A4_COLUMNS = 2
const A4_ROWS = 2
const A4_SLOTS = A4_COLUMNS * A4_ROWS
// 10x15 cm labels are a little taller than half an A4 sheet, so they print at ~98%.
const A4_MAX_SCALE = 0.98

/**
 * Without the DANFE option the API asks each agency shipment alone and sends `label_pages: 1`: the
 * label is the first page and the simplified DANFE follows it, so only the label pages are kept.
 */
export const keepLabelPages = async (source, labelPages) => {
  const count = Number(labelPages || 0)
  if (!count || source.getPageCount() <= count) return source

  const trimmed = await PDFDocument.create()
  const pages = await trimmed.copyPages(source, source.getPageIndices().slice(0, count))
  pages.forEach(page => trimmed.addPage(page))
  return trimmed
}

const loadDocuments = documents =>
  Promise.all(
    (Array.isArray(documents) ? documents : [])
      .filter(document => document?.content_base64)
      .map(async document =>
        keepLabelPages(await PDFDocument.load(String(document.content_base64)), document.label_pages),
      ),
  )

/**
 * Places every label page in a 2x2 grid on A4 portrait sheets, in order. Agency shipments printed
 * with the DANFE come with two pages (label + simplified DANFE), so they simply take two slots.
 */
export const composeA4Labels = async sources => {
  const output = await PDFDocument.create()
  const slotWidth = A4_WIDTH / A4_COLUMNS
  const slotHeight = A4_HEIGHT / A4_ROWS
  let sheet = null
  let slot = 0

  for (const source of sources) {
    const pages = await output.embedPages(source.getPages())

    pages.forEach(page => {
      if (slot % A4_SLOTS === 0) {
        sheet = output.addPage([A4_WIDTH, A4_HEIGHT])
      }

      const position = slot % A4_SLOTS
      const column = position % A4_COLUMNS
      const row = Math.floor(position / A4_COLUMNS)
      const scale = Math.min(
        A4_MAX_SCALE,
        slotWidth / page.width,
        slotHeight / page.height,
      )
      const width = page.width * scale
      const height = page.height * scale

      sheet.drawPage(page, {
        x: column * slotWidth + (slotWidth - width) / 2,
        y: A4_HEIGHT - (row + 1) * slotHeight + (slotHeight - height) / 2,
        width,
        height,
      })
      slot += 1
    })
  }

  return output.save()
}

/** Thermal printers take the original pages, one after the other. */
export const mergeLabels = async sources => {
  if (sources.length === 1) return sources[0].save()

  const output = await PDFDocument.create()
  for (const source of sources) {
    const pages = await output.copyPages(source, source.getPageIndices())
    pages.forEach(page => output.addPage(page))
  }

  return output.save()
}

let printFrame = null

export const returnFocusToDisplay = frame => {
  try {
    frame?.blur?.()
    if (typeof document !== 'undefined' && document.activeElement?.tagName === 'IFRAME') {
      document.activeElement.blur()
    }
    window.focus()
  } catch {
    // Nothing to do: the scanner guard tries again.
  }
}

const openBrowserPrint = bytes => {
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }))

  if (printFrame) {
    printFrame.remove()
    printFrame = null
  }

  const frame = document.createElement('iframe')
  frame.setAttribute('aria-hidden', 'true')
  Object.assign(frame.style, {
    position: 'fixed',
    right: '0',
    bottom: '0',
    width: '0',
    height: '0',
    border: '0',
  })
  frame.onload = () => {
    try {
      frame.contentWindow.focus()
      frame.contentWindow.print()
    } catch {
      window.open(url, '_blank')
    }
    // The PDF frame keeps the keyboard focus after the print dialog: the USB scanner (a keyboard)
    // would type into it and the display would never see the scans (ui-ppc#31).
    returnFocusToDisplay(frame)
  }
  frame.src = url
  document.body.appendChild(frame)
  printFrame = frame
}

export const canPrintLabels = () =>
  Platform.OS === 'web' && typeof document !== 'undefined' && typeof URL?.createObjectURL === 'function'

/** Builds the PDF for the chosen layout and opens the browser print dialog. Returns the page count. */
export const printLabelDocuments = async (documents, layout) => {
  const sources = await loadDocuments(documents)
  if (!sources.length) return 0

  const bytes = layout === LABEL_LAYOUT_A4
    ? await composeA4Labels(sources)
    : await mergeLabels(sources)

  openBrowserPrint(bytes)

  return sources.reduce((total, source) => total + source.getPageCount(), 0)
}
