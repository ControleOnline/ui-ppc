// Pure rules of the "worked today" list of the shipping conference (ui-ppc#22): what was scanned and packed
// today, one group per channel and delivery type ("Mercado Livre Flex: 12"). The API sends the rows in
// `worked_today` of the pending summary; the packed rows of `shipments` are the fallback of an older API.
import { normalizeChannel, resolveBrand } from './channelBrands'

const channelOrder = ['mercadolivre', 'shopee', 'amazon']

const todayPrefix = (now = new Date()) =>
  `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`

const isPackedToday = (row, now) => String(row?.packed_at || '').startsWith(todayPrefix(now))

/** Rows worked today: the API list, or the packed shipments of today when the API has no such list. */
export const workedRows = (summary, now = new Date()) => {
  if (Array.isArray(summary?.workedToday)) return summary.workedToday
  const shipments = Array.isArray(summary?.shipments) ? summary.shipments : []
  return shipments.filter(row => row?.packed && isPackedToday(row, now))
}

const groupKey = (channel, mode) => `${channel}:${String(mode || '').trim().toLowerCase()}`

/** `[{key, channel, brand, mode, count, products: [{key, name, variation, quantity}]}]`, biggest channel order first. */
export const groupWorkedToday = rows => {
  const groups = new Map()
  ;(Array.isArray(rows) ? rows : []).forEach(row => {
    const channel = normalizeChannel(row?.channel)
    const mode = String(row?.mode || '').trim()
    const key = groupKey(channel, mode)
    if (!groups.has(key)) groups.set(key, { key, channel, brand: resolveBrand(channel), mode, count: 0, products: new Map() })
    const group = groups.get(key)
    group.count += 1
    ;(Array.isArray(row?.products) ? row.products : []).forEach(product => {
      const productKey = `${product?.product_id || product?.sku || product?.name}|${product?.variation || ''}`
      const current = group.products.get(productKey) || { key: productKey, name: product?.name || '', variation: product?.variation || '', quantity: 0 }
      current.quantity += Number(product?.quantity || 0)
      group.products.set(productKey, current)
    })
  })
  const rank = channel => {
    const index = channelOrder.indexOf(channel)
    return index === -1 ? channelOrder.length : index
  }
  return [...groups.values()]
    .map(group => ({ ...group, products: [...group.products.values()] }))
    .sort((a, b) => rank(a.channel) - rank(b.channel) || b.count - a.count || a.mode.localeCompare(b.mode))
}

export const countWorked = groups => groups.reduce((sum, group) => sum + group.count, 0)

/** "Mercado Livre Flex" — channel and delivery type together. */
export const groupTitle = group => [group.brand.label, group.mode].filter(Boolean).join(' ')

/** Panel caption of the labels still to print per channel: "Mercado Livre Flex 5 · Shopee Flex 2" (ui-ppc#22). */
export const resolveChannelCaption = shipmentRows => {
  const rows = (Array.isArray(shipmentRows) ? shipmentRows : []).filter(row => row && !row.printed)
  const groups = groupWorkedToday(rows)
  // One channel only (the usual Mercado Livre day) adds nothing to the counts already shown.
  if (new Set(groups.map(group => group.channel)).size < 2) return ''
  return groups.map(group => `${groupTitle(group)} ${group.count}`).join(' · ')
}
