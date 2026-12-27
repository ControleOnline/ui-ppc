// Stock shown on the picking product screen (ui-ppc#147). Pure, jest runs it.
// Source: the product assistant scan (/product-assistant/scan, api-platform-integration#564), which answers
// the stock of any product of the company whether or not the assistant panel is turned on.

const toNumber = value => {
  const number = Number(value)
  return Number.isFinite(number) ? number : 0
}

/**
 * `{own, full, warehouses}` of an assistant scan answer: own = available outside Full, full = available
 * in Full warehouses (null when the company has none), warehouses = own warehouses with their quantity.
 */
export const summarizePickingStock = data => {
  const stock = data && typeof data === 'object' && data.stock && typeof data.stock === 'object' ? data.stock : null
  if (!stock) return null
  const rows = Array.isArray(stock.by_inventory) ? stock.by_inventory : []
  const fullRows = rows.filter(row => row?.fulfillment)
  return {
    own: toNumber(stock.available),
    full: fullRows.length ? fullRows.reduce((sum, row) => sum + toNumber(row?.available), 0) : null,
    warehouses: rows
      .filter(row => !row?.fulfillment)
      .map(row => ({ id: row?.inventory_id || row?.name, name: String(row?.name || ''), available: toNumber(row?.available) })),
  }
}
