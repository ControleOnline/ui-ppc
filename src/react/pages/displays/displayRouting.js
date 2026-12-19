// Warehouse x display x integration matrix (ui-ppc#55, api-platform-queue#24):
// which channels (Mercado Livre, Amazon, ...) and warehouses (depósitos) go to
// a display's picking/conference. The backend resolves the matrix; this file
// only carries the effective state and applies it to conference orders.

export const normalizeIntegrationKey = value => {
  const normalized = String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
  if (normalized === '99' || normalized === '99food') return 'food99'
  if (normalized === 'pdv') return 'pos'
  return normalized
}

const entityId = value => {
  if (!value) return null
  if (typeof value === 'number') return value
  if (typeof value === 'string') return Number(value.replace(/\D/g, '')) || null
  if (value.id) return Number(value.id) || null
  if (value['@id']) return Number(String(value['@id']).replace(/\D/g, '')) || null
  return null
}

/** Effective matrix as the configuration screen edits it. */
export const normalizeRoutingMatrix = response => ({
  channels: (Array.isArray(response?.channels) ? response.channels : []).map(channel => ({
    key: normalizeIntegrationKey(channel?.key),
    label: channel?.label || channel?.key || '',
    enabled: channel?.enabled !== false,
  })),
  inventories: (Array.isArray(response?.inventories) ? response.inventories : []).map(inventory => ({
    id: entityId(inventory?.id),
    name: inventory?.name || '',
    type: inventory?.type || '',
    fulfillment: Boolean(inventory?.fulfillment),
    enabled: inventory?.enabled !== false,
  })),
})

/** PUT body of /display-routing from the edited matrix. */
export const routingSavePayload = ({providerId, displayId, matrix}) => ({
  provider_id: providerId,
  display_id: displayId || null,
  channels: Object.fromEntries((matrix?.channels || []).map(channel => [channel.key, Boolean(channel.enabled)])),
  inventories: Object.fromEntries(
    (matrix?.inventories || []).filter(inventory => inventory.id).map(inventory => [inventory.id, Boolean(inventory.enabled)]),
  ),
})

const orderItems = order => {
  const items = order?.orderProducts || order?.order_products || order?.items || []
  return Array.isArray(items) ? items : []
}

/**
 * Conference display filter: the order channel must be on and at least one
 * item must come from an enabled warehouse (items without a warehouse, and
 * orders without items loaded, are not hidden by the warehouse gate).
 */
export const orderMatchesRouting = (order, matrix) => {
  if (!matrix) return true

  const channelKey = normalizeIntegrationKey(order?.app)
  const channel = (matrix.channels || []).find(entry => entry.key === channelKey)
  if (channel && !channel.enabled) return false
  if (!channel && channelKey && (matrix.channels || []).some(entry => !entry.enabled)) {
    // Unknown channel while some channel is off: "only Mercado Livre" keeps
    // anything else out, mirroring the backend all-channels cell.
    return false
  }

  const disabledWarehouses = new Set(
    (matrix.inventories || []).filter(inventory => !inventory.enabled).map(inventory => inventory.id),
  )
  if (disabledWarehouses.size === 0) return true

  const items = orderItems(order)
  if (items.length === 0) return true

  return items.some(item => {
    const warehouseId = entityId(item?.outInventory || item?.out_inventory)
    return !warehouseId || !disabledWarehouses.has(warehouseId)
  })
}
