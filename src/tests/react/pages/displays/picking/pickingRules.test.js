const {
  formatQuantity,
  looksLikeCode,
  normalizeBoard,
  packageRows,
  rememberPicked,
  parseQuantity,
  removeShipmentsFromBoard,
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

  it('label scan of a 4-item shipment: it is packed and its 4 lines leave the board', () => {
    const board = {
      groups: [
        { key: 'a', name: 'A', total: 2, picked: 2, remaining: 0, complete: true, lines: [{ order_id: 7, shipment_id: 's7', quantity: 1 }, { order_id: 8, shipment_id: 's8', quantity: 1 }] },
        { key: 'b', name: 'B', total: 1, picked: 1, remaining: 0, complete: true, lines: [{ order_id: 7, shipment_id: 's7', quantity: 1 }] },
        { key: 'c', name: 'C', total: 3, picked: 3, remaining: 0, complete: true, lines: [{ order_id: 7, shipment_id: 's7', quantity: 3 }] },
        { key: 'd', name: 'D', total: 1, picked: 0, remaining: 1, complete: false, lines: [{ order_id: 7, shipment_id: 's7', quantity: 1 }] },
        { key: 'e', name: 'E', total: 2, picked: 0, remaining: 2, complete: false, lines: [{ order_id: 9, quantity: 2 }] },
      ],
      totals: { pendingGroups: 2, pendingUnits: 3, pickedGroups: 3, shipments: 3 },
    }
    const next = removeShipmentsFromBoard(board, [7])
    expect(next.groups.map(group => group.key)).toEqual(['a', 'e'])
    expect(next.groups[0]).toMatchObject({ total: 1, picked: 1, remaining: 0, complete: true, orders: 1 })
    expect(next.totals).toMatchObject({ pendingGroups: 1, pendingUnits: 2, pickedGroups: 1 })
    // nothing to remove: same board; groups without line data are kept
    expect(removeShipmentsFromBoard(board, [])).toBe(board)
    expect(removeShipmentsFromBoard({ groups: [{ key: 'z', total: 1 }], totals: {} }, [7]).groups).toHaveLength(1)
  })
})

describe('packageRows (ui-ppc#97)', () => {
  it('maps shipment items to read-only rows with quantity', () => {
    expect(packageRows([
      { key: 'a', product_id: 5, name: 'Camiseta', variation: 'Azul', quantity: 2 },
      { key: 'b', name: 'Caneca', variation: '', quantity: '1' },
    ])).toEqual([
      { key: 'a', product_id: 5, name: 'Camiseta', variations: [{ label: '', value: 'Azul' }], quantity: 2 },
      { key: 'b', product_id: undefined, name: 'Caneca', variations: [], quantity: 1 },
    ])
  })
  it('tolerates a missing list', () => {
    expect(packageRows(null)).toEqual([])
  })

  describe('separated products stay on the right column', () => {
    const group = (key, extra = {}) => ({ key, name: key, total: 1, picked: 1, remaining: 0, complete: true, ...extra })

    it('keeps a complete group after its shipment is packed and leaves the board', () => {
      const first = rememberPicked(new Map(), [group('a'), group('b'), group('c', { picked: 0, remaining: 1, complete: false })])
      expect(first.done.map(item => item.key)).toEqual(['a', 'b'])
      // Label scanned: a and b leave the board, only c is left to pick.
      const second = rememberPicked(first.seen, [group('c', { picked: 0, remaining: 1, complete: false })])
      expect(second.done.map(item => item.key)).toEqual(['a', 'b'])
      // The end: nothing left on the board, the list is still there ("Nada para separar" never shows).
      const third = rememberPicked(second.seen, [])
      expect(third.done.map(item => item.key)).toEqual(['a', 'b'])
    })

    it('does not repeat a group that is on the board, and forgets one whose pick was undone', () => {
      const first = rememberPicked(new Map(), [group('a')])
      const again = rememberPicked(first.seen, [group('a')])
      expect(again.done).toHaveLength(1)
      const undone = rememberPicked(again.seen, [group('a', { picked: 0, remaining: 1, complete: false })])
      expect(undone.done).toEqual([])
      expect(rememberPicked(undone.seen, []).done).toEqual([])
    })

    it('tolerates a missing memory or board', () => {
      expect(rememberPicked(undefined, undefined).done).toEqual([])
    })
  })
})
