const { describe, expect, it } = global

const { isDisplayLabelPrintEnabled, isDisplayPackingItemScanEnabled } = require('../../../../../../react/pages/displays/orders/marketplace/labelPrintSetting')

describe('isDisplayLabelPrintEnabled (ui-ppc#39)', () => {
  it('is off by default', () => {
    expect(isDisplayLabelPrintEnabled(null)).toBe(false)
    expect(isDisplayLabelPrintEnabled({ configs: '{}' })).toBe(false)
    expect(isDisplayLabelPrintEnabled({ configs: '{"display-label-print-enabled":"0"}' })).toBe(false)
  })

  it('turns on with the device option', () => {
    expect(isDisplayLabelPrintEnabled({ configs: '{"display-label-print-enabled":"1"}' })).toBe(true)
    expect(isDisplayLabelPrintEnabled({ configs: { 'display-label-print-enabled': true } })).toBe(true)
  })
})

describe('isDisplayPackingItemScanEnabled (ui-ppc#85)', () => {
  it('is off by default: the label opens the package and "Fechar pacote" closes it', () => {
    expect(isDisplayPackingItemScanEnabled(null)).toBe(false)
    expect(isDisplayPackingItemScanEnabled({ configs: '{}' })).toBe(false)
    expect(isDisplayPackingItemScanEnabled({ configs: '{"display-packing-item-scan":"0"}' })).toBe(false)
  })

  it('is on when the key is set: the package closes after every item is scanned', () => {
    expect(isDisplayPackingItemScanEnabled({ configs: '{"display-packing-item-scan":"1"}' })).toBe(true)
    expect(isDisplayPackingItemScanEnabled({ configs: { 'display-packing-item-scan': true } })).toBe(true)
    expect(isDisplayPackingItemScanEnabled({ configs: '{"display-packing-item-scan":"on"}' })).toBe(true)
  })
})

const { isDisplayPickingScanPicksAll, isDisplayPrinterChangeAllowed } = require('../../../../../../react/pages/displays/orders/marketplace/labelPrintSetting')

describe('isDisplayPickingScanPicksAll (ui-ppc#115)', () => {
  it('is off by default: the scan opens the quantity box', () => {
    expect(isDisplayPickingScanPicksAll(null)).toBe(false)
    expect(isDisplayPickingScanPicksAll({ configs: '{"display-picking-scan-picks-all":"0"}' })).toBe(false)
  })

  it('is on with the device option: one scan picks everything left', () => {
    expect(isDisplayPickingScanPicksAll({ configs: '{"display-picking-scan-picks-all":"1"}' })).toBe(true)
  })
})

describe('isDisplayPrinterChangeAllowed (ui-ppc#114)', () => {
  it('is off by default: the label goes straight to the device printer', () => {
    expect(isDisplayPrinterChangeAllowed(null)).toBe(false)
    expect(isDisplayPrinterChangeAllowed({ configs: '{"display-allow-printer-change":"0"}' })).toBe(false)
  })

  it('is on only when the device allows changing the printer', () => {
    expect(isDisplayPrinterChangeAllowed({ configs: { 'display-allow-printer-change': '1' } })).toBe(true)
  })
})

const { isCompanyPrinterChangeAllowed } = require('../../../../../../react/pages/displays/orders/marketplace/labelPrintSetting')

describe('isCompanyPrinterChangeAllowed (ui-ppc#114, company rule from the Manager)', () => {
  it('is off by default: no printer choice, the labels go to the device printer', () => {
    expect(isCompanyPrinterChangeAllowed(null)).toBe(false)
    expect(isCompanyPrinterChangeAllowed({})).toBe(false)
    expect(isCompanyPrinterChangeAllowed('{"label-print-allow-printer-change":"0"}')).toBe(false)
    expect(isCompanyPrinterChangeAllowed({ 'label-print-allow-printer-change': false })).toBe(false)
  })

  it('ignores the old device key: the rule is the company one', () => {
    expect(isCompanyPrinterChangeAllowed({ 'display-allow-printer-change': '1' })).toBe(false)
  })

  it('is on only when the company allows changing the printer', () => {
    expect(isCompanyPrinterChangeAllowed({ 'label-print-allow-printer-change': '1' })).toBe(true)
    expect(isCompanyPrinterChangeAllowed('{"label-print-allow-printer-change":true}')).toBe(true)
  })
})
