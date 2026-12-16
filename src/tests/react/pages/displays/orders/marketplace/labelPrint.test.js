const { jest } = require('@jest/globals')
const { PDFDocument } = require('pdf-lib')

const { describe, expect, it } = global

jest.mock('react-native', () => ({ Platform: { OS: 'web' } }))
jest.mock('@controleonline/ui-common/src/api', () => ({ api: { fetch: jest.fn() } }))

const { keepLabelPages } = require('../../../../../../react/pages/displays/orders/marketplace/labelPrint')

const pdfWithPages = async count => {
  const document = await PDFDocument.create()
  for (let index = 0; index < count; index += 1) document.addPage([283, 425])
  return document
}

describe('keepLabelPages (ui-ppc#27)', () => {
  it('drops the DANFE page that follows the agency label', async () => {
    const trimmed = await keepLabelPages(await pdfWithPages(2), 1)
    expect(trimmed.getPageCount()).toBe(1)
  })

  it('keeps every page when the DANFE is printed with the label', async () => {
    expect((await keepLabelPages(await pdfWithPages(2), null)).getPageCount()).toBe(2)
  })

  it('keeps a single-page label as it is', async () => {
    const source = await pdfWithPages(1)
    expect(await keepLabelPages(source, 1)).toBe(source)
  })
})
