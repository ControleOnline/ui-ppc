const { describe, expect, it } = global

const { isDisplayLabelPrintEnabled, isDisplayPackingItemScanEnabled } = require('../../../../../../react/pages/displays/orders/marketplace/labelPrintSetting')

describe('isDisplayLabelPrintEnabled (ui-ppc#39, default on since ui-ppc#109)', () => {
  it('is on by default, without a stored value', () => {
    expect(isDisplayLabelPrintEnabled(null)).toBe(true)
    expect(isDisplayLabelPrintEnabled({ configs: '{}' })).toBe(true)
    expect(isDisplayLabelPrintEnabled({ configs: 'not json' })).toBe(true)
    expect(isDisplayLabelPrintEnabled({ configs: '{"display-label-print-enabled":""}' })).toBe(true)
  })

  it('stays on with an explicit true value', () => {
    expect(isDisplayLabelPrintEnabled({ configs: '{"display-label-print-enabled":"1"}' })).toBe(true)
    expect(isDisplayLabelPrintEnabled({ configs: { 'display-label-print-enabled': true } })).toBe(true)
  })

  it('turns off only with an explicit false-ish value', () => {
    for (const value of ['0', 'false', 'no', 'off', 'OFF', false, 0]) {
      expect(isDisplayLabelPrintEnabled({ configs: { 'display-label-print-enabled': value } })).toBe(false)
    }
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
