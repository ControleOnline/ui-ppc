// Item detail of the picking lists (ui-ppc#188): quantity colour rule and "to deliver today".
const { quantityTone } = require('../../../../../react/pages/displays/picking/pickingRules')
const { itemDetail, todayQuantity } = require('../../../../../react/pages/displays/picking/pickingDetail')
const { describe, expect, it } = global

const now = new Date(2026, 11, 29, 10, 0)
const line = (order, quantity, extra = {}) => ({ order_id: order, product_id: 7, name: 'Cabo', sku: 'C1', variation: 'Cor: Preto', quantity, ...extra })
const shipment = (order, quantity, day, extra = {}) => ({ order_id: order, shipment_id: `s${order}`, handling_limit: day, products: [line(order, quantity, extra)] })
const group = { key: '7:', product_id: 7, sku: 'C1', name: 'Cabo', variation: 'Cor: Preto', total: 3, picked: 1, order_ids: [1, 2], orders: 2 }

describe('quantityTone', () => {
  it('one unit keeps the text colour; more than one is highlighted', () => {
    expect(quantityTone(1)).toBe('normal')
    expect(quantityTone('1')).toBe('normal')
    expect(quantityTone(0)).toBe('normal')
    expect(quantityTone(2)).toBe('alert')
    expect(quantityTone('12')).toBe('alert')
    expect(quantityTone(undefined)).toBe('normal')
  })
})

describe('todayQuantity', () => {
  it('adds today, overdue and undated shipments and leaves later days out', () => {
    const shipments = [
      shipment(1, 2, '2026-12-29T23:59:00-03:00'),
      shipment(2, 1, '2026-12-28'),
      shipment(3, 4, null),
      shipment(4, 8, '2026-12-30T00:00:00-03:00'),
    ]
    expect(todayQuantity({ shipments, target: group, now })).toBe(7)
  })

  it('counts only the same product and variation', () => {
    const shipments = [
      shipment(1, 2, null),
      shipment(2, 5, null, { variation: 'Cor: Azul' }),
      shipment(3, 5, null, { product_id: 9, sku: 'X', name: 'Outro' }),
    ]
    expect(todayQuantity({ shipments, target: group, now })).toBe(2)
  })

  it('adds the orders of the group the summary does not carry (waiting for the invoice)', () => {
    expect(todayQuantity({ shipments: [shipment(1, 2, null)], target: group, group, now })).toBe(3)
  })

  it('is unknown while the summary was not read', () => {
    expect(todayQuantity({ shipments: null, target: group, now })).toBeNull()
  })
})

describe('itemDetail', () => {
  it('builds the detail of a list row and drops it when the row leaves', () => {
    const detail = itemDetail({ key: '7:' }, { groups: [group], shipments: [shipment(1, 2, null), shipment(2, 1, null)], now })
    expect(detail).toMatchObject({ quantity: 3, picked: 1, today: 3, orders: 2, packed: false })
    expect(itemDetail({ key: 'gone' }, { groups: [group] })).toBeNull()
    expect(itemDetail(null, { groups: [group] })).toBeNull()
  })

  it('reads the picked quantity of a packed product from the summary; unknown is not zero', () => {
    const product = { orderId: 1, productId: 7, name: 'Cabo', sku: 'C1', variation: 'Cor: Preto', quantity: 2, picked: 0 }
    const packed = [{ key: 's1', mode: 'Flex', externalCode: 'X1', products: [product] }]
    const selection = { packageKey: 's1', index: 0 }
    expect(itemDetail(selection, { packed, shipments: [shipment(1, 2, null, { picked_quantity: 2 })], now }))
      .toMatchObject({ quantity: 2, picked: 2, today: 2, externalCode: 'X1', packed: true, group: null })
    expect(itemDetail(selection, { packed, now })).toMatchObject({ picked: null, today: null })
  })
})
