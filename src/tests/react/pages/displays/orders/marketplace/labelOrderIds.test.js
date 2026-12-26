const {
  buildLabelsBody,
  buildPackInfo,
  groupOrderIds,
  labelTargets,
  packBadgeText,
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
    expect(groupOrderIds({ orders: 2, lines: [{ order_id: 10, shipment_id: 'a' }, { order_id: 11 }, { order_id: 10, shipment_id: 'a' }] })).toEqual([10, 11])
    expect(groupOrderIds({ orders: 2 })).toEqual([])
    expect(groupOrderIds(null)).toEqual([])
  })

  it('a product line spanning 3 shipments asks for exactly 3 labels', () => {
    const group = { orders: 3, lines: [{ order_id: 21, shipment_id: 'a1' }, { order_id: 22, shipment_id: 'a2' }, { order_id: 23, shipment_id: 'a3' }] }
    const targets = labelTargets(group)
    expect(targets.orderIds).toEqual([21, 22, 23])
    const body = buildLabelsBody(3, { selection: 'unprinted', orderIds: targets.orderIds })
    expect(body.order_ids).toEqual([21, 22, 23])
    expect(body.only_unprinted).toBe(false)
  })

  describe('packs: one shipment with several products is one label', () => {
    const groups = [
      { key: 'g1', name: 'Camiseta', lines: [{ order_id: 1, shipment_id: '9001234' }] },
      { key: 'g2', name: 'Calça', lines: [{ order_id: 2, shipment_id: '9001234' }] },
      { key: 'g3', name: 'Boné', lines: [{ order_id: 3, shipment_id: '9001234' }, { order_id: 4, shipment_id: '7777' }] },
    ]

    it('prints one label from any of the 3 lines, and again only as a reprint', () => {
      const first = labelTargets(groups[0])
      expect(first).toEqual({ orderIds: [1], keys: ['s9001234'], reprint: false })
      expect(labelTargets(groups[1], first.keys).reprint).toBe(true)
      expect(labelTargets(groups[1], first.keys).orderIds).toEqual([2])
      // the line with a second shipment only asks for the one not printed yet
      expect(labelTargets(groups[2], first.keys)).toEqual({ orderIds: [4], keys: ['s7777'], reprint: false })
    })

    it('counts the items of the pack for the badge', () => {
      const info = buildPackInfo(groups[0], groups)
      expect(info.items).toBe(3)
      expect(info.others).toEqual(['Calça', 'Boné'])
      expect(packBadgeText(info)).toBe('Pacote com 3 itens · envio 1234')
      expect(buildPackInfo({ key: 'x', lines: [{ order_id: 8, shipment_id: 'z' }] }, groups)).toBeNull()
      expect(packBadgeText(null)).toBe('')
    })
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
