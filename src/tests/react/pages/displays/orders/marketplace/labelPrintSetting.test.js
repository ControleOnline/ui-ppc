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
