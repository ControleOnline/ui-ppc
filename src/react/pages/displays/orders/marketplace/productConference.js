// Pure rules of the product conference on the shipping display (ui-ppc#43).

const normalizeCode = value => String(value ?? '').trim().toUpperCase()

export const productKey = (product, index = 0) =>
  String(product?.order_product_id || `${product?.product_id || 'product'}-${index}`)

/** Products of the scanned shipment that were not checked yet, in the order of the shipment. */
export const pendingProducts = (packing, checkedKeys = []) => {
  const products = Array.isArray(packing?.products) ? packing.products : []
  const checked = new Set(checkedKeys)
  return products
    .map((product, index) => ({ ...product, key: productKey(product, index) }))
    .filter(product => !checked.has(product.key))
}

/** Product of the open shipment whose barcode, GTIN or SKU is the scanned code. */
export const findProductByCode = (products, code) => {
  const scanned = normalizeCode(code)
  if (!scanned) return null
  return (Array.isArray(products) ? products : []).find(product =>
    [product?.gtin, product?.ean, product?.barcode, product?.sku]
      .map(normalizeCode)
      .some(candidate => candidate && candidate === scanned),
  ) || null
}

/** Everything inside the open shipment, for the "Fechar pacote" view of the picking display (ui-ppc#85). */
export const summarizePackage = packing => {
  const products = Array.isArray(packing?.products) ? packing.products : []
  const items = products.map((product, index) => ({
    key: productKey(product, index),
    name: product?.name || '',
    variation: product?.variation || '',
    product_id: product?.product_id,
    quantity: Number(product?.quantity || 0),
  }))
  return {
    orderId: packing?.order_id ?? null,
    packed: Boolean(packing?.packed),
    items,
    itemCount: items.length,
    totalUnits: items.reduce((sum, item) => sum + item.quantity, 0),
  }
}

export const formatQuantity = value => {
  const quantity = Number(value || 0)
  return Number.isInteger(quantity) ? String(quantity) : quantity.toLocaleString('pt-BR')
}

// The stage follows the window: 1 at 1920 px (TV 1080p), smaller on a desktop, phone stacks the photo.
export const resolveStageScale = width => {
  const value = Number(width || 0) / 1920
  return Math.min(1.25, Math.max(0.42, value || 1))
}

// Shipment details of a label scan (ui-ppc#73): order number, shipping type, recipient and zip, shown on
// every scan result, including the red "Pacote já enviado". Empty fields are left out.
export const shipmentDetails = result => {
  if (!result || typeof result !== 'object') return []
  const order = String(result.external_code || '').trim() || (result.order_id ? `#${result.order_id}` : '')
  const zip = String(result.zip_code || '').replace(/\D/g, '')
  return [
    { key: 'order', value: order },
    { key: 'mode', value: String(result.mode || '').trim() },
    { key: 'receiver', value: String(result.receiver_name || '').trim() },
    { key: 'zip', value: zip.length === 8 ? `${zip.slice(0, 5)}-${zip.slice(5)}` : String(result.zip_code || '').trim() },
  ].filter(row => row.value)
}
