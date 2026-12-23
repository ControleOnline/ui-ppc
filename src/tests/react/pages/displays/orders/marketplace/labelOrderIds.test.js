const {
  buildLabelsBody,
  groupOrderIds,
  normalizeOrderIds,
} = require('../../../../../../react/pages/displays/orders/marketplace/labelOrderIds')

const { describe, expect, it } = global

describe('labelOrderIds', () => {
  it('normalizes ids from numbers, strings and IRIs without duplicates', () => {
    expect(normalizeOrderIds([5, '5', '/orders/7', { id: 9 }, null, 'x', 0])).toEqual([5, 7, 9])
    expect(normalizeOrderIds(12)).toEqual([12])
  })

  it('reads the order ids of a picking group from order_ids or from its lines', () => {
    expect(groupOrderIds({ order_ids: [1, 2] })).toEqual([1, 2])
    expect(groupOrderIds({ orders: 2, lines: [{ order_id: 10, shipment_id: 'a' }, { order_id: 11 }, { order_id: 10 }] })).toEqual([10, 11])
    expect(groupOrderIds({ orders: 2 })).toEqual([])
    expect(groupOrderIds(null)).toEqual([])
  })

  it('builds the labels body: pending ones, or a reprint of specific shipments', () => {
    expect(buildLabelsBody(3, { selection: 'unprinted' })).toEqual({ provider_id: 3, only_unprinted: true, format: 'pdf' })
    expect(buildLabelsBody(3, { selection: 'all' }).only_unprinted).toBe(false)
    expect(buildLabelsBody(3, { selection: 'unprinted', orderIds: [4, 5] })).toEqual({
      provider_id: 3,
      only_unprinted: false,
      order_ids: [4, 5],
      format: 'pdf',
    })
  })
})
