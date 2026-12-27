const { describe, expect, it } = global

const { summarizePickingStock } = require('../../../../../react/pages/displays/picking/pickingStock')

describe('summarizePickingStock (ui-ppc#147)', () => {
  it('own stock, Full apart and the own warehouses', () => {
    const stock = summarizePickingStock({
      found: true,
      stock: {
        available: 7,
        by_inventory: [
          { inventory_id: 1, name: 'Loja', available: 5, fulfillment: false },
          { inventory_id: 2, name: 'Depósito', available: 2, fulfillment: false },
          { inventory_id: 3, name: 'Full', available: 11, fulfillment: true },
        ],
      },
    })
    expect(stock).toEqual({
      own: 7,
      full: 11,
      warehouses: [
        { id: 1, name: 'Loja', available: 5 },
        { id: 2, name: 'Depósito', available: 2 },
      ],
    })
  })

  it('no Full warehouse: full is null; no stock answer: null', () => {
    expect(summarizePickingStock({ stock: { available: 0, by_inventory: [] } })).toEqual({ own: 0, full: null, warehouses: [] })
    expect(summarizePickingStock({ found: false })).toBeNull()
    expect(summarizePickingStock(null)).toBeNull()
  })
})
