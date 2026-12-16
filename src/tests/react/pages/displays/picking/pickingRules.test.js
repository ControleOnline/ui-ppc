const {
  formatQuantity,
  looksLikeCode,
  normalizeBoard,
  parseQuantity,
  searchGroups,
  swatchOf,
} = require('../../../../../react/pages/displays/picking/pickingRules')
const {describe, expect, it} = global

describe('picking rules (ui-ppc#41)', () => {
  it('tells a scanned code from a typed quantity', () => {
    expect(looksLikeCode('7891234567895')).toBe(true)
    expect(looksLikeCode('MLB123')).toBe(true)
    expect(looksLikeCode('12')).toBe(false)
    expect(looksLikeCode('')).toBe(false)
  })

  it('reads the typed quantity; empty means everything left', () => {
    expect(parseQuantity('', 5)).toBe(5)
    expect(parseQuantity('3', 5)).toBe(3)
    expect(parseQuantity('1,5', 5)).toBe(1.5)
    expect(parseQuantity('0', 5)).toBe(null)
    expect(parseQuantity('', 0)).toBe(null)
    expect(parseQuantity('abc', 5)).toBe(null)
  })

  it('formats quantities in pt-BR', () => {
    expect(formatQuantity(3)).toBe('3')
    expect(formatQuantity(1.5)).toBe('1,5')
  })

  it('searches by every typed word in name, SKU and variation', () => {
    const groups = [
      { key: 'a', name: 'Hub USB 4 portas', sku: 'MLB1', variation: 'Cor: Preto' },
      { key: 'b', name: 'Hub USB 4 portas', sku: 'MLB1', variation: 'Cor: Branco' },
      { key: 'c', name: 'Cabo USB-C', sku: 'MLB2', variation: '' },
    ]
    expect(searchGroups(groups, 'hub preto').map(g => g.key)).toEqual(['a'])
    expect(searchGroups(groups, 'mlb2').map(g => g.key)).toEqual(['c'])
    expect(searchGroups(groups, '')).toEqual([])
  })

  it('normalizes the board answer', () => {
    expect(normalizeBoard({ groups: [{ key: 'a' }], totals: { pending_groups: 2, pending_units: 7, picked_groups: 1, shipments: 4 } }))
      .toEqual({ groups: [{ key: 'a' }], totals: { pendingGroups: 2, pendingUnits: 7, pickedGroups: 1, shipments: 4 } })
    expect(normalizeBoard(null).groups).toEqual([])
  })

  it('gives a swatch only to colour variations', () => {
    expect(swatchOf({ label: 'Cor', value: 'Preto' })).toBe('#1F1F1F')
    expect(swatchOf({ label: 'Voltagem', value: 'Preto' })).toBe(null)
    expect(swatchOf({ label: 'Cor', value: 'Dourado-escuro' })).toBe('#B8892E')
  })
})
