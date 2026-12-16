const { describe, expect, it } = global

const { isDisplayLabelPrintEnabled } = require('../../../../../../react/pages/displays/orders/marketplace/labelPrintSetting')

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
