// Pure rules of the three lists of the picking display: "A separar", "Separados" and "Embalados".
import { workedRows } from '../orders/marketplace/workedToday'

export const LIST_PENDING = 'pending'
export const LIST_PICKED = 'picked'
export const LIST_PACKED = 'packed'
export const LIST_DELIVERY = 'delivery'

const packageKey = row => String(row?.shipment_id || row?.order_id || '')

const packedProducts = products =>
  (Array.isArray(products) ? products : []).map(product => ({
    orderId: Number(product?.order_id || 0),
    productId: product?.product_id,
    name: product?.name || '',
    sku: product?.sku || '',
    variation: product?.variation || '',
    quantity: Number(product?.quantity || 0),
    picked: Number(product?.picked_quantity || 0),
  }))

const packageOf = row => ({
  key: packageKey(row),
  orderId: Number(row?.order_id || 0) || null,
  orderIds: (Array.isArray(row?.order_ids) && row.order_ids.length ? row.order_ids : [row?.order_id]).map(Number).filter(Boolean),
  externalCode: String(row?.external_code || ''),
  channel: row?.channel || '',
  mode: String(row?.mode || ''),
  // Already left (a Flex parcel collected by the driver): the label still prints, it cannot go back to the list.
  left: Boolean(row?.left),
  products: packedProducts(row?.products),
})

/** Package of a label scan answer: it goes to "Embalados" at once, without waiting for the API. */
export const packedFromScan = scan => (scan?.order_id && packageKey(scan) ? packageOf(scan) : null)

/** Adds a scanned package on top; the same shipment never appears twice. */
export const addPacked = (list, entry) =>
  entry ? [entry, ...list.filter(item => item.key !== entry.key)] : list

/**
 * "Embalados": the labels scanned in this session first, then what the API says was packed today
 * (`worked_today`, so the list survives a restart). `summary.shipments` completes the order data.
 */
export const packedPackages = (localPacked, summary, now = new Date()) => {
  const details = new Map((Array.isArray(summary?.shipments) ? summary.shipments : []).map(row => [packageKey(row), row]))
  const packages = new Map()
  ;(Array.isArray(localPacked) ? localPacked : []).forEach(entry => packages.set(entry.key, entry))
  workedRows(summary, now).forEach(row => {
    const key = packageKey(row)
    if (!key) return
    // A package scanned in this session that the API now shows as gone keeps the scan data, marked as left.
    if (packages.has(key)) {
      if (row?.left) packages.set(key, { ...packages.get(key), left: true })
      return
    }
    packages.set(key, packageOf({ ...details.get(key), ...row }))
  })
  return [...packages.values()]
}

/**
 * An empty list is not on screen. The focus (the wide main column) goes to the first list with items:
 * A separar, Separados, Embalados, then Entregas de hoje; the others stay on the side in that same order.
 */
export const arrangeLists = ({ pending = 0, picked = 0, packed = 0, delivery = 0 } = {}) => {
  const filled = [[LIST_PENDING, pending], [LIST_PICKED, picked], [LIST_PACKED, packed], [LIST_DELIVERY, delivery]]
    .filter(([, count]) => count > 0)
    .map(([name]) => name)
  return { main: filled[0] || null, side: filled.slice(1) }
}

/** Cards per row: phone 1, portrait tablet 2, wide (landscape) tablet 3. */
export const cardColumns = (width, height) => {
  if (!(width >= 600)) return 1
  return width >= 900 && width > height ? 3 : 2
}

/**
 * Flat data of the card grid, for one virtualised list: each section is its title followed by rows of
 * `columns` items. `sections` = `[{name, items}]`.
 */
export const gridRows = (sections, columns) => sections.flatMap(({ name, items }) => {
  const rows = [{ key: `title-${name}`, name, title: true }]
  for (let start = 0; start < items.length; start += columns) {
    const slice = items.slice(start, start + columns)
    rows.push({ key: `${name}-${slice.map(item => item.key).join('|')}`, name, items: slice })
  }
  return rows
})
