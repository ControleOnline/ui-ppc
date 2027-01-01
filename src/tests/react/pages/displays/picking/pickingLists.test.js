// Three lists of the picking display: A separar, Separados and Embalados.
// The hook runs with a minimal stand-in for React (the CI installs only jest + babel).
const mockSlots = []
let mockCursor = 0
const mockSlot = initial => {
  const index = mockCursor++
  if (!(index in mockSlots)) mockSlots[index] = { value: typeof initial === 'function' ? initial() : initial }
  return mockSlots[index]
}
jest.mock('react', () => ({
  useState: initial => {
    const slot = mockSlot(initial)
    return [slot.value, next => { slot.value = typeof next === 'function' ? next(slot.value) : next }]
  },
  useRef: initial => mockSlot({ current: initial }).value,
  useCallback: callback => callback,
  useEffect: () => {},
}), { virtual: true })
jest.mock('../../../../../react/pages/displays/orders/useKeyboardScanner', () => () => {})
jest.mock('../../../../../react/pages/displays/orders/orderConference', () => ({ normalizeScanCode: code => String(code).trim() }))
jest.mock('../../../../../react/pages/displays/picking/pickingTexts', () => ({ pt: key => key }))
jest.mock('../../../../../react/pages/displays/picking/pickingApi', () => ({
  fetchPickingBoard: jest.fn(),
  learnPickingBarcode: jest.fn(),
  newIdempotencyKey: () => 'pk-test',
  recordPicked: jest.fn(),
  scanPickingCode: jest.fn(),
}))

const api = require('../../../../../react/pages/displays/picking/pickingApi')
const usePicking = require('../../../../../react/pages/displays/picking/usePicking').default
const { removeShipmentsFromBoard } = require('../../../../../react/pages/displays/picking/pickingRules')
const { addPacked, arrangeLists, packedFromScan, packedPackages } = require('../../../../../react/pages/displays/picking/pickingLists')
const { beforeEach, describe, expect, it } = global

const group = (key, orderIds, extra = {}) => ({
  key, product_id: Number(key), variation: '', name: `Produto ${key}`, sku: `SKU${key}`,
  total: 1, picked: 0, remaining: 1, complete: false, order_ids: orderIds, orders: orderIds.length, ...extra,
})
const done = { picked: 1, remaining: 0, complete: true }
const board = groups => ({ groups, totals: {} })
const counts = (current, packed = []) => ({
  pending: current.groups.filter(item => !item.complete).length,
  picked: current.groups.filter(item => item.complete).length,
  packed: packed.length,
})
const scanAnswer = (orderId, productId, extra = {}) => ({
  found: true, order_id: orderId, order_ids: [orderId], shipment_id: `S${orderId}`, external_code: `200${orderId}`,
  channel: 'mercadolivre', mode: 'Flex', packed: false,
  products: [{ order_id: orderId, product_id: productId, name: `Produto ${productId}`, sku: `SKU${productId}`, quantity: 1, variation: '', picked_quantity: 0 }],
  ...extra,
})
const flush = () => new Promise(resolve => setTimeout(resolve, 0))
const render = options => {
  mockCursor = 0
  return usePicking({ companyId: 1, ...options })
}

describe('product scan and "Separar" button → Separados', () => {
  beforeEach(() => {
    mockSlots.length = 0
    api.recordPicked.mockReset().mockResolvedValue({ group: group('1', [10], done) })
    api.fetchPickingBoard.mockReset().mockResolvedValue({ groups: [group('1', [10], done)] })
    api.scanPickingCode.mockReset().mockResolvedValue({ found: true, group: group('1', [10]) })
  })

  const expectSeparated = async () => {
    await flush()
    const picking = render()
    expect(api.recordPicked).toHaveBeenCalledWith(1, expect.objectContaining({ key: '1', quantity: 1 }))
    expect(arrangeLists(counts(picking.board))).toEqual({ main: 'picked', side: [] })
  }

  it('records the product read by the scanner', async () => {
    render({ scanPicksAll: true }).handleScan('7891234567895')
    await expectSeparated()
  })

  it('records the unit of the "Separar" button', async () => {
    render().pickOne(group('1', [10]))
    await expectSeparated()
  })
})

describe('label scan → Embalados', () => {
  const start = board([group('1', [10]), group('2', [20], done)])
  const scan = (list, answer) => {
    const packed = addPacked(list, packedFromScan(answer))
    const next = removeShipmentsFromBoard(start, packed.flatMap(item => item.orderIds), packed.flatMap(item => item.products))
    return { packed, next }
  }

  it('leaves "A separar" at once, even without a product scan', () => {
    const { packed, next } = scan([], scanAnswer(10, 1))
    expect(next.groups.map(item => item.key)).toEqual(['2'])
    expect(packed.map(item => item.key)).toEqual(['S10'])
    expect(arrangeLists(counts(next, packed))).toEqual({ main: 'picked', side: ['packed'] })
  })

  it('leaves "Separados" when the separated product is packed', () => {
    const { packed, next } = scan([], scanAnswer(20, 2))
    expect(next.groups.map(item => item.key)).toEqual(['1'])
    expect(arrangeLists(counts(next, packed))).toEqual({ main: 'pending', side: ['packed'] })
  })

  it('takes only the packed units of a product shared with another shipment', () => {
    const shared = board([group('1', [10, 11], { total: 3, picked: 1, remaining: 2 })])
    const answer = scanAnswer(10, 1)
    answer.products[0].picked_quantity = 1
    const entry = packedFromScan(answer)
    const [left] = removeShipmentsFromBoard(shared, entry.orderIds, entry.products).groups
    expect(left).toMatchObject({ total: 2, picked: 0, remaining: 2, complete: false, order_ids: [11], orders: 1 })
    // The reload after the API saved it has no order 10 any more: nothing is taken twice.
    const reloaded = board([left])
    expect(removeShipmentsFromBoard(reloaded, entry.orderIds, entry.products)).toBe(reloaded)
  })

  it('removes every order of a cart shipment', () => {
    const entry = packedFromScan(scanAnswer(10, 1, { order_ids: [10, 20] }))
    expect(removeShipmentsFromBoard(start, entry.orderIds, entry.products).groups).toEqual([])
  })

  it('keeps the list after a restart from what the API says was packed today, without repeating', () => {
    const summary = {
      workedToday: [
        { shipment_id: 'S10', channel: 'mercadolivre', mode: 'Flex', products: [{ product_id: 1, name: 'Produto 1', quantity: 1 }] },
        { shipment_id: 'S30', channel: 'mercadolivre', mode: 'Flex', products: [] },
      ],
      shipments: [{ shipment_id: 'S30', order_id: 30, external_code: '20030' }],
    }
    const local = addPacked([], packedFromScan(scanAnswer(10, 1)))
    expect(packedPackages(local, summary).map(item => [item.key, item.orderId])).toEqual([['S10', 10], ['S30', 30]])
    expect(packedPackages([], summary).map(item => item.key)).toEqual(['S10', 'S30'])
    expect(packedPackages([], undefined)).toEqual([])
  })

  it('keeps the order of a Flex parcel that already left, marked as left (CON-1814)', () => {
    // Gone parcels are not in `shipments` any more: the order comes in the worked_today row itself.
    const summary = {
      workedToday: [
        { shipment_id: 'S60', order_id: 74660, order_ids: [74660], external_code: '2000020494021648', left: true, channel: 'mercadolivre', mode: 'Flex', products: [] },
        { shipment_id: 'S10', left: true, channel: 'mercadolivre', mode: 'Flex', products: [] },
      ],
      shipments: [],
    }
    const local = addPacked([], packedFromScan(scanAnswer(10, 1)))
    const packed = packedPackages(local, summary)
    expect(packed.map(item => [item.key, item.orderId, item.externalCode, item.left])).toEqual([
      ['S10', 10, '20010', true],
      ['S60', 74660, '2000020494021648', true],
    ])
    expect(packed[1].orderIds).toEqual([74660])
  })
})

describe('empty lists and focus', () => {
  it('focuses A separar, then Separados, then Embalados, and hides the empty ones', () => {
    expect(arrangeLists({ pending: 2, picked: 1, packed: 1 })).toEqual({ main: 'pending', side: ['picked', 'packed'] })
    expect(arrangeLists({ pending: 0, picked: 1, packed: 1 })).toEqual({ main: 'picked', side: ['packed'] })
    expect(arrangeLists({ pending: 0, picked: 0, packed: 1 })).toEqual({ main: 'packed', side: [] })
    expect(arrangeLists({ pending: 2, picked: 0, packed: 0 })).toEqual({ main: 'pending', side: [] })
    expect(arrangeLists()).toEqual({ main: null, side: [] })
  })
})

describe('card grid', () => {
  const { cardColumns, gridRows } = require('../../../../../react/pages/displays/picking/pickingLists')

  it('has 1, 2 or 3 cards per row by screen', () => {
    expect(cardColumns(390, 844)).toBe(1)
    expect(cardColumns(800, 1280)).toBe(2)
    expect(cardColumns(1280, 800)).toBe(3)
  })

  it('puts a title before the rows of each list', () => {
    const rows = gridRows([{ name: 'packed', items: [{ key: 'a' }, { key: 'b' }, { key: 'c' }] }], 2)
    expect(rows.map(row => row.key)).toEqual(['title-packed', 'packed-a|b', 'packed-c'])
  })
})
