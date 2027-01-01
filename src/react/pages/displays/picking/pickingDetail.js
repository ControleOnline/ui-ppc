// Pure rules of the item detail of the picking lists (ui-ppc#188). No React, no requests.
import { isProductOfGroup } from './pickingRules'

const toNumber = value => {
  const number = Number(value)
  return Number.isFinite(number) ? number : 0
}

const dayOf = (now = new Date()) =>
  `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`

const limitDay = value => String(value?.date || value || '').slice(0, 10)

const shipmentKey = row => String(row?.shipment_id || row?.order_id || '')

const asProduct = row => ({ ...row, productId: row?.productId ?? row?.product_id, orderId: row?.orderId ?? row?.order_id })

/** A packed product (not canonical id) and a board group of the same product + variation. */
const asGroup = product => ({ product_id: product.productId, sku: product.sku, name: product.name, variation: product.variation })

/**
 * Units of one product + variation still to deliver today: the pending shipments with the dispatch limit
 * today or before (or unknown), plus what the list group holds for orders the summary does not carry
 * (waiting for the invoice, they also go out today). Each order is counted once: a repeated shipment is
 * skipped, and a group whose orders are all in the summary adds nothing. Null while it was not read.
 */
export const todayQuantity = ({ shipments, target, group = null, now = new Date() }) => {
  if (!Array.isArray(shipments)) return null
  const today = dayOf(now)
  const inGroup = new Set((group?.order_ids || []).map(Number))
  const seen = new Set()
  const covered = new Set()
  let sum = 0
  let known = 0
  shipments.forEach(shipment => {
    const key = shipmentKey(shipment)
    if (key && seen.has(key)) return
    seen.add(key)
    ;[shipment?.order_id, ...(shipment?.order_ids || [])].forEach(id => covered.add(Number(id)))
    const day = limitDay(shipment?.handling_limit)
    ;(Array.isArray(shipment?.products) ? shipment.products : []).map(asProduct).forEach(product => {
      if (!isProductOfGroup(product, target)) return
      const quantity = toNumber(product.quantity)
      if (inGroup.has(Number(product.orderId ?? shipment.order_id))) known += quantity
      if (!day || day <= today) sum += quantity
    })
  })
  const uncovered = [...inGroup].some(id => !covered.has(id))
  return sum + (uncovered ? Math.max(0, toNumber(group.total) - known) : 0)
}

const listDetail = ({ group, shipments, now }) => ({
  packed: false,
  group,
  productId: group.product_id,
  variationId: group.variation_id || '',
  name: group.name || '',
  sku: group.sku || '',
  variations: Array.isArray(group.variations) ? group.variations : [],
  barcodes: Array.isArray(group.barcodes) ? group.barcodes : [],
  quantity: toNumber(group.total),
  picked: toNumber(group.picked),
  today: todayQuantity({ shipments, target: group, group, now }),
  orders: toNumber(group.orders),
  shipBy: limitDay(group.handling_limit),
  shipping: Object.keys(group.modes || {}).join(' · '),
  externalCode: '',
  channel: '',
  left: false,
  // Product whose labels the detail can print (same shape the list card used to send).
  labelGroup: group,
})

const packedDetail = ({ item, index, groups, shipments, now }) => {
  const product = item.products[index]
  if (!product) return null
  const target = asGroup(product)
  const shipment = (shipments || []).find(row => shipmentKey(row) === item.key)
  const group = groups.find(candidate => isProductOfGroup(product, candidate)) || null
  return {
    packed: true,
    group: null,
    productId: product.productId,
    variationId: '',
    name: product.name,
    sku: product.sku || '',
    variations: product.variation ? [{ label: '', value: product.variation }] : [],
    barcodes: group?.barcodes || [],
    quantity: toNumber(product.quantity),
    // Packed counts as separated, even when the label was scanned without picking first.
    picked: toNumber(product.quantity),
    today: todayQuantity({ shipments, target, group, now }),
    orders: 1,
    shipBy: limitDay(shipment?.handling_limit),
    shipping: item.mode || '',
    externalCode: item.externalCode || '',
    channel: item.channel || '',
    // A package that already left cannot be sent back to rechecking (shown as "já saiu").
    left: Boolean(item.left),
    labelGroup: item.orderId
      ? { name: item.products?.[0]?.name || item.externalCode, order_ids: item.orderIds?.length ? item.orderIds : [item.orderId] }
      : null,
  }
}

/**
 * Detail of the tapped row, rebuilt from the current lists so it follows a reload. `selection` is
 * `{key}` (A separar / Separados) or `{packageKey, index}` (Embalados). Null when the row is gone.
 * `shipments` = pending summary shipments, null while it was not read.
 */
export const itemDetail = (selection, { groups = [], packed = [], shipments = null, now = new Date() } = {}) => {
  if (!selection) return null
  if (selection.key !== undefined) {
    const group = groups.find(candidate => candidate.key === selection.key)
    return group ? listDetail({ group, shipments, now }) : null
  }
  const item = packed.find(candidate => candidate.key === selection.packageKey)
  return item ? packedDetail({ item, index: selection.index, groups, shipments, now }) : null
}
