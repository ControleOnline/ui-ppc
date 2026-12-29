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

/**
 * Board without the shipments already packed (label scanned, ui-ppc#85): their lines leave every group
 * (the units leave total and picked), and a group left without lines disappears.
 * Groups that carry no line data are kept: the next board reload from the API settles them.
 */
export const removeShipmentsFromBoard = (board, orderIds = []) => {
  const gone = new Set((Array.isArray(orderIds) ? orderIds : []).map(Number).filter(Boolean))
  if (!gone.size || !board?.groups?.length) return board
  const groups = []
  board.groups.forEach(group => {
    const key = LINE_KEYS.find(name => Array.isArray(group?.[name]) && group[name].length)
    if (!key) {
      groups.push(group)
      return
    }
    const lines = group[key]
    const kept = lines.filter(line => !gone.has(Number(line?.order_id ?? line?.orderId)))
    if (kept.length === lines.length) {
      groups.push(group)
      return
    }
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
  return { ...board, groups, totals: { ...board.totals, ...recount(groups) } }
}

/**
 * Separated products stay on the right column while the operator scans the rest, and the list stays on screen
 * at the end (Kim, 28/12: two separated products vanished and the screen said "Nada para separar agora").
 * A packed shipment leaves the board (removeShipmentsFromBoard, and the API drops it on the next load), so the
 * groups seen complete are remembered here: `seen` is key → group, `done` is what the column shows.
 * A group that is on the board again but not complete (a pick undone) is forgotten.
 *
 * @returns {{seen: Map<string, object>, done: object[]}}
 */
export const rememberPicked = (seen, groups) => {
  const list = Array.isArray(groups) ? groups : []
  const onBoard = new Map(list.map(group => [group?.key, group]))
  const next = new Map()
  ;(seen instanceof Map ? seen : new Map()).forEach((group, key) => {
    const current = onBoard.get(key)
    if (!current) next.set(key, group)
  })
  list.forEach(group => {
    if (group?.complete) next.set(group.key, group)
  })
  const done = [
    ...list.filter(group => group?.complete),
    ...[...next.values()].filter(group => !onBoard.has(group.key)),
  ]
  return { seen: next, done }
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
