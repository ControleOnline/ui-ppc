// Pure helpers of the picking display (no React), ui-ppc#41.
import { groupShipments } from '../orders/marketplace/labelOrderIds'

const LINE_KEYS = ['lines', 'items', 'shipments', 'orders_list', 'order_lines']

/** A burst of 8+ digits (EAN/UPC/GTIN) or any letter is a scanned code, never a typed quantity. */
export const looksLikeCode = value => {
  const text = String(value || '').trim()
  return /^\d{8,}$/.test(text) || /[^\d.,]/.test(text)
}

/** Typed quantity; empty means "everything that is left". Null when it is not a positive number. */
export const parseQuantity = (value, remaining) => {
  const text = String(value || '').trim().replace(',', '.')
  if (text === '') return remaining > 0 ? remaining : null
  const quantity = Number(text)
  return Number.isFinite(quantity) && quantity > 0 ? quantity : null
}

export const formatQuantity = value => {
  const quantity = Number(value || 0)
  return Number.isInteger(quantity) ? String(quantity) : quantity.toLocaleString('pt-BR')
}

/** "R$ 10,00"; "—" when there is no price. */
export const formatMoney = value => {
  const amount = Number(value)
  return Number.isFinite(amount) && amount > 0
    ? amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
    : '—'
}

/** Quantity of an item on the lists: more than one unit is highlighted in red (ui-ppc#188). */
export const quantityTone = quantity => (Number(quantity) > 1 ? 'alert' : 'normal')

/** Groups whose name, SKU or variation contain every word typed. */
export const searchGroups = (groups, query) => {
  const words = String(query || '').toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) return []
  return (Array.isArray(groups) ? groups : []).filter(group => {
    const haystack = `${group?.name || ''} ${group?.sku || ''} ${group?.variation || ''}`.toLowerCase()
    return words.every(word => haystack.includes(word))
  })
}

export const normalizeBoard = response => ({
  groups: Array.isArray(response?.groups) ? response.groups : [],
  totals: {
    pendingGroups: Number(response?.totals?.pending_groups || 0),
    pendingUnits: Number(response?.totals?.pending_units || 0),
    pickedGroups: Number(response?.totals?.picked_groups || 0),
    shipments: Number(response?.totals?.shipments || 0),
  },
})

// Colour words of the variation get a swatch (the display is read from 2–3 m away).
const SWATCHES = {
  preto: '#1F1F1F', preta: '#1F1F1F', branco: '#FFFFFF', branca: '#FFFFFF', cinza: '#9CA3AF', prata: '#C0C0C0',
  azul: '#3B82F6', vermelho: '#DC2626', vermelha: '#DC2626', verde: '#16A34A', amarelo: '#FACC15', amarela: '#FACC15',
  rosa: '#F472B6', roxo: '#7C3AED', roxa: '#7C3AED', laranja: '#F97316', marrom: '#7C4A21', bege: '#E7D7B9',
  dourado: '#B8892E', dourada: '#B8892E', lilás: '#C4B5FD', vinho: '#7F1D1D', grafite: '#4B5563', transparente: null,
}

export const swatchOf = variation => {
  const label = String(variation?.label || '').toLowerCase()
  if (label && !/cor|color/.test(label)) return null
  const first = String(variation?.value || '').toLowerCase().split(/[\s-]+/)[0]
  return SWATCHES[first] || null
}

const recount = groups => ({
  pendingGroups: groups.filter(group => !group.complete).length,
  pendingUnits: groups.filter(group => !group.complete).reduce((sum, group) => sum + Number(group.remaining || 0), 0),
  pickedGroups: groups.filter(group => group.complete).length,
})

const sameText = (a, b) => String(a || '').trim() === String(b || '').trim() && String(a || '').trim() !== ''

export const isProductOfGroup = (product, group) =>
  String(product?.variation || '').trim() === String(group?.variation || '').trim()
  && (Number(product?.productId) === Number(group?.product_id) || sameText(product?.sku, group?.sku) || sameText(product?.name, group?.name))

/**
 * The API board groups carry only `order_ids`: a group whose orders were all packed leaves; in a shared group
 * the packed products (from the label scan) leave the totals. Returns the same group, the adjusted one or null.
 */
const removeOrdersFromGroup = (group, gone, products) => {
  const orderIds = (Array.isArray(group?.order_ids) ? group.order_ids : []).map(Number)
  const leaving = orderIds.filter(id => gone.has(id))
  if (!leaving.length) return group
  const kept = orderIds.filter(id => !gone.has(id))
  if (!kept.length) return null
  const packed = (Array.isArray(products) ? products : [])
    .filter(product => leaving.includes(Number(product?.orderId)) && isProductOfGroup(product, group))
  const sum = field => packed.reduce((total, product) => total + Number(product?.[field] || 0), 0)
  const total = Math.max(0, Number(group.total || 0) - sum('quantity'))
  const picked = Math.min(total, Math.max(0, Number(group.picked || 0) - sum('picked')))
  if (total <= 0) return null
  return { ...group, order_ids: kept, orders: kept.length, total, picked, remaining: total - picked, complete: picked >= total }
}

/**
 * Board without the shipments already packed (label scanned, ui-ppc#85): their units leave every group, and a
 * group left without orders disappears. It works on the screen at once, before the API reload.
 */
export const removeShipmentsFromBoard = (board, orderIds = [], products = []) => {
  const gone = new Set((Array.isArray(orderIds) ? orderIds : []).map(Number).filter(Boolean))
  if (!gone.size || !board?.groups?.length) return board
  const groups = []
  let changed = false
  board.groups.forEach(group => {
    const key = LINE_KEYS.find(name => Array.isArray(group?.[name]) && group[name].length)
    if (!key) {
      const next = removeOrdersFromGroup(group, gone, products)
      changed = changed || next !== group
      if (next) groups.push(next)
      return
    }
    const lines = group[key]
    const kept = lines.filter(line => !gone.has(Number(line?.order_id ?? line?.orderId)))
    if (kept.length === lines.length) {
      groups.push(group)
      return
    }
    changed = true
    if (!kept.length) return
    const removed = lines
      .filter(line => !kept.includes(line))
      .reduce((sum, line) => sum + Number(line?.quantity || 0), 0)
    const total = Math.max(0, Number(group.total || 0) - removed)
    const picked = Math.min(total, Math.max(0, Number(group.picked || 0) - removed))
    groups.push({
      ...group,
      [key]: kept,
      total,
      picked,
      remaining: total - picked,
      complete: total > 0 && picked >= total,
      orders: groupShipments({ [key]: kept }).length || kept.length,
    })
  })
  return changed ? { ...board, groups, totals: { ...board.totals, ...recount(groups) } } : board
}

// Packing view (ui-ppc#97): shipment products as read-only rows shaped like picking groups
// (cover photo, name, variation chip, quantity as text, never an input).
export const packageRows = items =>
  (Array.isArray(items) ? items : []).map(item => ({
    key: item.key,
    product_id: item.product_id,
    name: item.name || '',
    variations: item.variation ? [{ label: '', value: String(item.variation) }] : [],
    quantity: Number(item.quantity || 0),
  }))
