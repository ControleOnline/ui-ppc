/**
 * Pure rules of the product assistant (app-community#2141, ui-ppc#138). No React, no stores: every rule
 * here is unit tested. API: /product-assistant/* (api-platform-integration#564).
 */

// APP_TYPE values of app-community (app.config.js DEFAULT_DISPLAY_NAMES): the key the settings are saved by.
export const ASSISTANT_APPS = [
  { value: 'SERVICE', label: 'Service' },
  { value: 'PPC', label: 'PCP' },
  { value: 'MANAGER', label: 'Manager' },
  { value: 'POS', label: 'PDV' },
  { value: 'ADMIN', label: 'Admin' },
  { value: 'CRM', label: 'CRM' },
  { value: 'DELIVERY', label: 'Delivery' },
]

export const ASSISTANT_ITEMS = ['stock', 'purchased', 'suggestion', 'addresses', 'suppliers', 'last_purchases']

// Default of every item when the company never saved the assistant (all on; Design/UX decision).
export const DEFAULT_ITEM_TABS = {
  stock: 'summary',
  purchased: 'summary',
  suggestion: 'summary',
  addresses: 'summary',
  suppliers: 'details',
  last_purchases: 'details',
}

export const DEFAULT_SETTINGS = Object.freeze({
  app: '',
  enabled: false,
  can_close: false,
  overlay: false,
  items: Object.freeze(
    ASSISTANT_ITEMS.reduce((acc, key) => ({ ...acc, [key]: Object.freeze({ enabled: true, tab: DEFAULT_ITEM_TABS[key] }) }), {}),
  ),
  ai: Object.freeze({ name: '', people_id: null }),
})

/** Numeric id of `12`, `'12'` or `'/people/12'`; null otherwise. */
export const normalizeId = value => {
  const id = Number(String(value?.id || value?.['@id'] || value || '').replace(/\D+/g, ''))
  return id > 0 ? id : null
}

const normalizeTab = (value, fallback) => (value === 'summary' || value === 'details' ? value : fallback)

/** Settings from the API merged over the defaults: unknown keys dropped, missing ones filled. */
export const mergeSettings = (raw = {}) => {
  const source = raw && typeof raw === 'object' ? raw : {}
  const rawItems = source.items && typeof source.items === 'object' ? source.items : {}
  const items = {}
  ASSISTANT_ITEMS.forEach(key => {
    const item = rawItems[key] && typeof rawItems[key] === 'object' ? rawItems[key] : {}
    items[key] = {
      enabled: item.enabled === undefined ? true : Boolean(item.enabled),
      tab: normalizeTab(item.tab, DEFAULT_ITEM_TABS[key]),
    }
  })
  const ai = source.ai && typeof source.ai === 'object' ? source.ai : {}
  return {
    app: String(source.app || ''),
    enabled: Boolean(source.enabled),
    can_close: Boolean(source.can_close),
    overlay: Boolean(source.overlay),
    items,
    // The backend sends no image URL: the photo is the avatar of the AI person (people_id), resolved here.
    ai: { name: String(ai.name || '').trim(), people_id: normalizeId(ai.people_id) },
  }
}

/** Payload of PUT /product-assistant/settings. */
export const settingsPayload = (companyId, settings) => {
  const merged = mergeSettings(settings)
  return {
    company_id: companyId,
    app: merged.app,
    enabled: merged.enabled,
    can_close: merged.can_close,
    overlay: merged.overlay,
    items: merged.items,
  }
}

/**
 * Enabled items per tab. A label shows no Detalhes tab (Design/UX): its details go away. With nothing in
 * Detalhes the tabs are hidden (`showTabs` false).
 */
export const splitItems = (settings, source = 'product') => {
  const { items } = mergeSettings(settings)
  const summary = []
  const details = []
  ASSISTANT_ITEMS.forEach(key => {
    if (!items[key].enabled) return
    if (items[key].tab === 'details') {
      if (source !== 'label') details.push(key)
    } else {
      summary.push(key)
    }
  })
  return { summary, details, showTabs: details.length > 0 }
}

const toNumber = value => {
  const number = Number(value)
  return Number.isFinite(number) ? number : 0
}

export const formatQuantity = value => {
  const number = toNumber(value)
  return Number.isInteger(number) ? String(number) : number.toLocaleString('pt-BR', { maximumFractionDigits: 3 })
}

/**
 * Numbers behind "Comprar" (the "?" button). Position = available + transit − reserved + purchased, the
 * same formula as the auto management (AutoManageCalculator::stockPosition, api-platform-products#27).
 */
export const suggestionExplanation = result => {
  const stock = result?.stock || {}
  const suggestion = result?.suggestion || {}
  const position = suggestion.position !== undefined && suggestion.position !== null
    ? toNumber(suggestion.position)
    : toNumber(stock.available) + toNumber(stock.transit) - toNumber(stock.reserved) + toNumber(result?.purchased)
  const minimum = toNumber(suggestion.minimum ?? stock.minimum)
  const maximum = toNumber(suggestion.maximum ?? stock.maximum)
  const quantity = Math.max(0, Math.round(toNumber(suggestion.quantity)))
  let reason = suggestion.reason
  if (!reason) reason = minimum <= 0 ? 'no_minimum' : position < minimum ? 'below_minimum' : 'enough'
  return {
    available: toNumber(stock.available),
    transit: toNumber(stock.transit),
    reserved: toNumber(stock.reserved),
    purchased: toNumber(result?.purchased),
    position,
    minimum,
    maximum,
    quantity,
    reason,
  }
}

/** Vertical offset of the floating button kept inside the screen (top/bottom margins). */
export const clampOffset = (value, { height, size = 62, top = 24, bottom = 24 } = {}) => {
  const min = top
  const max = Math.max(min, toNumber(height) - size - bottom)
  const number = toNumber(value)
  return Math.min(max, Math.max(min, number))
}

/** The button was dropped on the × at the bottom (only offered when the company lets the user close it). */
export const isOverCloseTarget = (offset, { height, size = 62, zone = 96 } = {}) =>
  toNumber(offset) + size >= toNumber(height) - zone

/** Initial on the button when the AI has no photo; `fallback` (translated by the caller) when it has no name. */
export const aiInitial = (name, fallback = '') => {
  const letter = String(name || '').trim().charAt(0)
  return letter ? letter.toUpperCase() : fallback
}

// Purchase order status → tone of the dot (the text always goes along: colour is never the only sign).
export const purchaseStatusTone = realStatus => {
  const value = String(realStatus || '').toLowerCase()
  if (['closed', 'paid', 'delivered', 'received'].includes(value)) return 'success'
  if (['canceled', 'cancelled'].includes(value)) return 'danger'
  if (['open', 'pending'].includes(value)) return 'warning'
  return 'neutral'
}

/** `{found:false}` and garbage both mean "not found"; a valid result keeps its shape. */
export const normalizeScanResult = raw => {
  if (!raw || typeof raw !== 'object' || !raw.found || !raw.product) {
    return { found: false, code: String(raw?.code || ''), reason: raw?.reason || 'unknown_code' }
  }
  return {
    ...raw,
    addresses: Array.isArray(raw.addresses) ? raw.addresses : [],
    suppliers: Array.isArray(raw.suppliers) ? raw.suppliers : [],
    last_purchases: Array.isArray(raw.last_purchases) ? raw.last_purchases : [],
    stock: raw.stock || {},
    suggestion: raw.suggestion || {},
  }
}

/** Offline vs any other error: offline offers "Tentar de novo". */
export const isOfflineError = error => {
  if (!error) return false
  if (typeof navigator !== 'undefined' && navigator && navigator.onLine === false) return true
  const message = String(error?.message || error || '').toLowerCase()
  return message.includes('network') || message.includes('failed to fetch') || message.includes('timeout')
}

/**
 * Internal code P<id>[-variation] of a product the display shows (picking group, shipment product, order
 * item): the scan endpoint resolves it like a SKU. `product_id` may be an id, an IRI or a product object.
 */
export const productAssistantCode = ({ product_id: productId, product, variation_id: variationId } = {}) => {
  const id = normalizeId(productId || product)
  if (!id) return ''
  const variation = String(variationId || '').trim()
  return /^\w+$/.test(variation) ? `P${id}-${variation}` : `P${id}`
}

/**
 * Code the Separação display sends to the assistant for what it is showing (app-community#2141): the
 * scanned code of a lookup, or the internal code of an opened picking group.
 */
export const displayAssistantCode = ({ screen, current, notFound } = {}) => {
  if (screen === 'consult') return String(notFound?.code || '').trim()
  if (screen === 'product' && current?.product_id) return productAssistantCode(current)
  return ''
}
