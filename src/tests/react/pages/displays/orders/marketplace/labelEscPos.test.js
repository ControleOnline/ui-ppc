const { jest } = require('@jest/globals')
const { PDFDocument } = require('pdf-lib')

const { describe, expect, it } = global

jest.mock('react-native', () => ({ Platform: { OS: 'web' } }))
jest.mock('@controleonline/ui-common/src/api', () => ({ api: { fetch: jest.fn() } }))

const {
  buildThermalLabelJobs,
  renderPdfPagesToGray,
  rgbaToGray,
} = require('../../../../../../react/pages/displays/orders/marketplace/labelEscPos')

// pdf.js stand-in: every page is a 10x15 cm sheet with a black block in the middle.
const fakePdfJs = pages => ({
  getDocument: () => ({
    promise: Promise.resolve({
      numPages: pages,
      getPage: async () => ({
        getViewport: ({ scale }) => ({ width: 283 * scale, height: 425 * scale }),
        render: () => ({ promise: Promise.resolve() }),
        cleanup: () => {},
      }),
      destroy: async () => {},
    }),
  }),
})

const createCanvas = (width, height) => ({
  getContext: () => ({
    fillRect: () => {},
    getImageData: () => {
      const data = new Uint8ClampedArray(width * height * 4).fill(255)
      for (let y = Math.floor(height * 0.2); y < height * 0.4; y += 1) {
        for (let x = Math.floor(width * 0.2); x < width * 0.8; x += 1) {
          data.fill(0, (y * width + x) * 4, (y * width + x) * 4 + 3)
        }
      }
      return { data }
    },
  }),
})

const twoPageLabel = async () => {
  const document = await PDFDocument.create()
  document.addPage([283, 425])
  document.addPage([283, 425])
  return document.saveAsBase64()
}

describe('Mercado Livre label on an 80 mm thermal printer (app-community#2164)', () => {
  it('converts RGBA to gray over a white background', () => {
    const rgba = Uint8ClampedArray.from([0, 0, 0, 255, 255, 255, 255, 255, 0, 0, 0, 0])
    expect([...rgbaToGray(rgba, 3, 1)]).toEqual([0, 255, 255])
  })

  it('renders one bitmap per page, 2x the printable width', async () => {
    const pages = await renderPdfPagesToGray(new Uint8Array(1), { pdfJs: fakePdfJs(2), createCanvas })
    expect(pages).toHaveLength(2)
    expect(pages[0].width).toBe(1152)
  })

  it('builds one ESC/POS job per label page, 576 dots wide, ending with the cut', async () => {
    const jobs = await buildThermalLabelJobs([{ content_base64: await twoPageLabel() }], {
      pdfJs: fakePdfJs(2),
      createCanvas,
    })

    expect(jobs).toHaveLength(2)
    jobs.forEach(job => {
      expect([...job.slice(0, 2)]).toEqual([0x1b, 0x40])
      // GS v 0 header: 72 bytes per row = 576 dots.
      expect([...job.slice(2, 8)]).toEqual([0x1d, 0x76, 0x30, 0x00, 72, 0])
      expect([...job.slice(-3)]).toEqual([0x1d, 0x56, 0x00])
    })
  })

  it('cuts after every label: one cut per label, never a single cut at the end of the batch', async () => {
    const single = async () => {
      const document = await PDFDocument.create()
      document.addPage([283, 425])
      return document.saveAsBase64()
    }
    const jobs = await buildThermalLabelJobs(
      [{ content_base64: await twoPageLabel() }, { content_base64: await single() }],
      { pdfJs: fakePdfJs(3), createCanvas },
    )

    const cuts = job => {
      let count = 0
      for (let index = 0; index + 2 < job.length; index += 1) {
        if (job[index] === 0x1d && job[index + 1] === 0x56 && job[index + 2] === 0x00) count += 1
      }
      return count
    }
    expect(jobs).toHaveLength(3)
    expect(jobs.map(cuts)).toEqual([1, 1, 1])
  })

  it('returns no job when there is no label document', async () => {
    expect(await buildThermalLabelJobs([], { pdfJs: fakePdfJs(0), createCanvas })).toEqual([])
  })
})
