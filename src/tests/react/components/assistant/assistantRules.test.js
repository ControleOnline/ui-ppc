import {
  aiInitial,
  clampOffset,
  DEFAULT_SETTINGS,
  displayAssistantCode,
  isOverCloseTarget,
  mergeSettings,
  normalizeId,
  normalizeScanResult,
  productAssistantCode,
  purchaseStatusTone,
  settingsPayload,
  splitItems,
  suggestionExplanation,
} from '../../../../react/components/assistant/assistantRules'

describe('product assistant settings (app-community#2141)', () => {
  it('is off by default with every item on, details only for suppliers and last purchases', () => {
    const settings = mergeSettings({})
    expect(settings.enabled).toBe(false)
    expect(settings.can_close).toBe(false)
    expect(Object.values(settings.items).every(item => item.enabled)).toBe(true)
    expect(settings.items.stock.tab).toBe('summary')
    expect(settings.items.suppliers.tab).toBe('details')
    expect(settings.items.last_purchases.tab).toBe('details')
    expect(mergeSettings(DEFAULT_SETTINGS)).toEqual(settings)
  })

  it('keeps saved values, drops unknown keys and bad tabs', () => {
    const settings = mergeSettings({
      enabled: 1,
      can_close: true,
      items: { stock: { enabled: false }, suppliers: { tab: 'summary' }, purchased: { tab: 'weird' }, foo: { enabled: true } },
      ai: { name: ' Clara ', people_id: '/people/42' },
    })
    expect(settings.enabled).toBe(true)
    expect(settings.items.stock).toEqual({ enabled: false, tab: 'summary' })
    expect(settings.items.suppliers.tab).toBe('summary')
    expect(settings.items.purchased.tab).toBe('summary')
    expect(settings.items.foo).toBeUndefined()
    expect(settings.ai).toEqual({ name: 'Clara', people_id: 42 })
  })

  it('builds the PUT payload without the AI identity', () => {
    const payload = settingsPayload(21, { app: 'PPC', enabled: true, ai: { name: 'x' } })
    expect(payload).toMatchObject({ company_id: 21, app: 'PPC', enabled: true, can_close: false, overlay: false })
    expect(payload.ai).toBeUndefined()
    expect(Object.keys(payload.items)).toHaveLength(6)
  })
})

describe('tabs', () => {
  it('splits enabled items and shows tabs only with something in Detalhes', () => {
    expect(splitItems({})).toEqual({
      summary: ['stock', 'purchased', 'suggestion', 'addresses'],
      details: ['suppliers', 'last_purchases'],
      showTabs: true,
    })
    const noDetails = splitItems({ items: { suppliers: { enabled: false }, last_purchases: { tab: 'summary' } } })
    expect(noDetails.showTabs).toBe(false)
    expect(noDetails.summary).toContain('last_purchases')
  })

  it('a label has no Detalhes tab', () => {
    const split = splitItems({}, 'label')
    expect(split.details).toEqual([])
    expect(split.showTabs).toBe(false)
  })
})

describe('suggestion explanation', () => {
  it('uses the server numbers when present', () => {
    const numbers = suggestionExplanation({
      stock: { available: 4, transit: 1, reserved: 2, minimum: 5, maximum: 20 },
      purchased: 3,
      suggestion: { quantity: 14, position: 6, minimum: 10, maximum: 20, reason: 'below_minimum' },
    })
    expect(numbers).toMatchObject({ available: 4, purchased: 3, position: 6, minimum: 10, quantity: 14, reason: 'below_minimum' })
  })

  it('computes the position and the reason when the server sends only stock', () => {
    expect(suggestionExplanation({ stock: { available: 4, transit: 1, reserved: 2, minimum: 5, maximum: 20 }, purchased: 3 }))
      .toMatchObject({ position: 6, reason: 'enough', quantity: 0 })
    expect(suggestionExplanation({ stock: { available: 1, minimum: 5 }, purchased: 0 }).reason).toBe('below_minimum')
    expect(suggestionExplanation({ stock: { available: 1 } }).reason).toBe('no_minimum')
  })
})

describe('floating button drag', () => {
  it('keeps the button inside the screen', () => {
    expect(clampOffset(-50, { height: 800 })).toBe(24)
    expect(clampOffset(5000, { height: 800 })).toBe(800 - 62 - 24)
    expect(clampOffset(300, { height: 800 })).toBe(300)
    expect(clampOffset('x', { height: 800 })).toBe(24)
    expect(clampOffset(100, { height: 50 })).toBe(24)
  })

  it('detects the drop on the × at the bottom', () => {
    expect(isOverCloseTarget(700, { height: 800 })).toBe(true)
    expect(isOverCloseTarget(400, { height: 800 })).toBe(false)
  })
})

describe('helpers', () => {
  it('initial of the AI name', () => {
    expect(aiInitial(' clara')).toBe('C')
    expect(aiInitial('', 'IA')).toBe('IA')
    expect(aiInitial('')).toBe('')
  })

  it('status tone never decides alone (text goes along)', () => {
    expect(purchaseStatusTone('closed')).toBe('success')
    expect(purchaseStatusTone('open')).toBe('warning')
    expect(purchaseStatusTone('canceled')).toBe('danger')
    expect(purchaseStatusTone('xyz')).toBe('neutral')
  })

  it('normalizes scan answers', () => {
    expect(normalizeScanResult({ found: false, code: '1', reason: 'unknown_code' })).toEqual({ found: false, code: '1', reason: 'unknown_code' })
    expect(normalizeScanResult(null).found).toBe(false)
    const ok = normalizeScanResult({ found: true, product: { id: 1 } })
    expect(ok.addresses).toEqual([])
    expect(ok.suppliers).toEqual([])
  })

  it('normalizes ids', () => {
    expect(normalizeId('/people/7')).toBe(7)
    expect(normalizeId(0)).toBeNull()
  })

  it('code of what the PCP display shows', () => {
    expect(displayAssistantCode({ screen: 'consult', notFound: { code: ' 789 ' } })).toBe('789')
    expect(displayAssistantCode({ screen: 'product', current: { product_id: 12, variation_id: '345' } })).toBe('P12-345')
    expect(displayAssistantCode({ screen: 'product', current: { product_id: 12, variation_id: 'Azul / M' } })).toBe('P12')
    expect(displayAssistantCode({ screen: 'list' })).toBe('')
  })

  it('builds the internal code of a shipment product or an order item for the Conferência displays', () => {
    expect(productAssistantCode({ product_id: 7 })).toBe('P7')
    expect(productAssistantCode({ product: '/products/88' })).toBe('P88')
    expect(productAssistantCode({ product: { '@id': '/products/9' }, variation_id: '12' })).toBe('P9-12')
    expect(productAssistantCode({})).toBe('')
  })
})
