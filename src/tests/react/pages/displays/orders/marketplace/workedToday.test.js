const { resolveChannelCaption, groupWorkedToday, workedRows, countWorked, groupTitle } = require('../../../../../../react/pages/displays/orders/marketplace/workedToday')
const { resolveBrand, normalizeChannel } = require('../../../../../../react/pages/displays/orders/marketplace/channelBrands')
const { describe, expect, it } = global

const product = (name, quantity = 1, extra = {}) => ({ product_id: name, name, quantity, ...extra })

describe('worked today list (ui-ppc#22)', () => {
  it('groups by channel and delivery type, with the count of packages', () => {
    const rows = [
      { channel: 'mercadolivre', mode: 'Flex', products: [product('Copo', 2)] },
      { channel: 'mercadolivre', mode: 'Flex', products: [product('Copo', 1)] },
      { mode: 'Agência', products: [product('Garrafa')] },
      { channel: 'shopee', mode: 'Flex', products: [product('Copo')] },
      { channel: 'amazon', mode: '', products: [product('Copo')] },
    ]
    const groups = groupWorkedToday(rows)
    expect(groups.map(group => [groupTitle(group), group.count])).toEqual([
      ['Mercado Livre Flex', 2],
      ['Mercado Livre Agência', 1],
      ['Shopee Flex', 1],
      ['Amazon', 1],
    ])
    expect(countWorked(groups)).toBe(5)
    // The same product of a group adds up its units: "3× Copo".
    expect(groups[0].products).toEqual([{ key: 'Copo|', name: 'Copo', variation: '', quantity: 3 }])
  })

  it('rows without channel are Mercado Livre, and an unknown channel keeps its name', () => {
    expect(normalizeChannel(undefined)).toBe('mercadolivre')
    expect(resolveBrand('Mercado_Livre').label).toBe('Mercado Livre')
    expect(resolveBrand('magalu').label).toBe('Magalu')
  })

  it('uses the API list, or the packed shipments of today when the API has none', () => {
    const now = new Date(2026, 11, 28, 10, 0, 0)
    expect(workedRows({ workedToday: [{ mode: 'Flex' }] }, now)).toEqual([{ mode: 'Flex' }])
    const summary = { workedToday: null, shipments: [
      { packed: true, packed_at: '2026-12-28 09:10:00' },
      { packed: true, packed_at: '2026-12-27 09:10:00' },
      { packed: false, packed_at: null },
    ] }
    expect(workedRows(summary, now)).toHaveLength(1)
    expect(groupWorkedToday([])).toEqual([])
  })

  it('names the labels still to print per channel only when more than one channel has them', () => {
    expect(resolveChannelCaption([{ mode: 'Flex', printed: false }, { mode: 'Flex', printed: false }])).toBe('')
    expect(resolveChannelCaption([
      { mode: 'Flex', printed: false },
      { channel: 'shopee', mode: 'Flex', printed: false },
      { channel: 'shopee', mode: 'Flex', printed: true },
    ])).toBe('Mercado Livre Flex 1 · Shopee Flex 1')
  })
})
