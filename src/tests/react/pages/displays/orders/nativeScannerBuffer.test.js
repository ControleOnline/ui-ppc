const { finalizeScan, readScannerText, shouldRefocus } = require('../../../../../react/pages/displays/orders/nativeScannerBuffer')
const { describe, expect, it } = global

describe('native scanner buffer (ui-ppc#100)', () => {
  it('waits for a line end', () => {
    expect(readScannerText('78912345')).toEqual({ code: null, rest: '78912345' })
  })
  it('returns the code when Enter arrives and keeps what follows', () => {
    expect(readScannerText('7891234\n')).toEqual({ code: '7891234', rest: '' })
    expect(readScannerText('7891234\r\n555')).toEqual({ code: '7891234', rest: '555' })
  })
  it('ignores too short bursts', () => {
    expect(finalizeScan(' 12 ')).toBe('')
    expect(finalizeScan(' 123 ')).toBe('123')
    expect(readScannerText('12\n').code).toBe('')
  })
  it('refocuses only when nothing else is focused', () => {
    const own = {}
    expect(shouldRefocus({ focusedInput: null, ownInput: own })).toBe(true)
    expect(shouldRefocus({ focusedInput: own, ownInput: own })).toBe(true)
    expect(shouldRefocus({ focusedInput: {}, ownInput: own })).toBe(false)
  })
})
