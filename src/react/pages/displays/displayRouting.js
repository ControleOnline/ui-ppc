// Warehouse x display x integration matrix (ui-ppc#55, api-platform-queue#24):
// which channels (Mercado Livre, Amazon, ...) and warehouses (depósitos) go to
// a display's picking/conference. The backend resolves the matrix; this file
// carries the effective state, the screen rules (default, summary, per-cell
// exceptions) and applies it to conference orders.
//
// Resolution mirrors DisplayRoutingRules (queue): an exact cell
// (warehouse + channel, display before company) wins; otherwise the channel
// gate AND the warehouse gate must both allow.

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

export const cellKey = (inventoryId, channelKey) => `${inventoryId}:${channelKey}`

/**
 * Exact cells (warehouse + channel) split by scope: `cells` belong to this
 * display and are what the fine-tune grid edits; `companyCells` apply to every
 * display and are read-only here.
 */
const exactCells = (rows, displayId) => {
  const cells = {}
  const companyCells = {}
  ;(Array.isArray(rows) ? rows : []).forEach(row => {
    const inventoryId = entityId(row?.inventory_id)
    const channel = normalizeIntegrationKey(row?.integration_key)
    if (!inventoryId || !channel) return
    const rowDisplay = entityId(row?.display_id)
    if (rowDisplay && displayId && rowDisplay === displayId) cells[cellKey(inventoryId, channel)] = Boolean(row.enabled)
    else if (!rowDisplay) companyCells[cellKey(inventoryId, channel)] = Boolean(row.enabled)
  })
  return {cells, companyCells}
}

/** Effective matrix as the configuration screen edits it. */
export const normalizeRoutingMatrix = response => {
  const displayId = entityId(response?.display_id)
  return {
    displayId,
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
    ...exactCells(response?.rows, displayId),
  }
}

/** PUT body of /display-routing from the edited matrix. */
export const routingSavePayload = ({providerId, displayId, matrix}) => {
  const payload = {
    provider_id: providerId,
    display_id: displayId || null,
    channels: Object.fromEntries((matrix?.channels || []).map(channel => [channel.key, Boolean(channel.enabled)])),
    inventories: Object.fromEntries(
      (matrix?.inventories || []).filter(inventory => inventory.id).map(inventory => [inventory.id, Boolean(inventory.enabled)]),
    ),
  }
  const cells = Object.entries(matrix?.cells || {})
  // Per-cell exceptions only exist for a saved display: the company rule is
  // edited elsewhere and never from this screen.
  if (displayId && cells.length > 0) {
    payload.rows = cells.map(([key, enabled]) => {
      const [inventoryId, channel] = key.split(':')
      return {display_id: displayId, inventory_id: Number(inventoryId), integration_key: channel, enabled: Boolean(enabled)}
    })
  }
  return payload
}

const findChannel = (matrix, key) => (matrix?.channels || []).find(entry => entry.key === key)
const findInventory = (matrix, id) => (matrix?.inventories || []).find(entry => entry.id === id)

/** Exact cell value (display before company) or null when not configured. */
export const cellOverride = (matrix, inventoryId, channelKey) => {
  const key = cellKey(inventoryId, channelKey)
  if (key in (matrix?.cells || {})) return matrix.cells[key]
  if (key in (matrix?.companyCells || {})) return matrix.companyCells[key]
  return null
}

const gateEnabled = (matrix, inventoryId, channelKey) =>
  findChannel(matrix, channelKey)?.enabled !== false && findInventory(matrix, inventoryId)?.enabled !== false

export const cellEnabled = (matrix, inventoryId, channelKey) => {
  const override = cellOverride(matrix, inventoryId, channelKey)
  return override === null ? gateEnabled(matrix, inventoryId, channelKey) : override
}

/** A cell is an exception when it differs from what the two gates decide. */
export const isCellException = (matrix, inventoryId, channelKey) => {
  const override = cellOverride(matrix, inventoryId, channelKey)
  return override !== null && override !== gateEnabled(matrix, inventoryId, channelKey)
}

export const toggleRoutingEntry = (matrix, section, key) => ({
  ...matrix,
  [section]: matrix[section].map(entry =>
    (section === 'channels' ? entry.key === key : entry.id === key) ? {...entry, enabled: !entry.enabled} : entry,
  ),
})

export const toggleRoutingCell = (matrix, inventoryId, channelKey) => ({
  ...matrix,
  cells: {...(matrix.cells || {}), [cellKey(inventoryId, channelKey)]: !cellEnabled(matrix, inventoryId, channelKey)},
})

const hasExceptions = matrix =>
  [...Object.keys(matrix?.cells || {}), ...Object.keys(matrix?.companyCells || {})].some(key => {
    const [inventoryId, channel] = key.split(':')
    return isCellException(matrix, Number(inventoryId), channel)
  })

/** Default = effective behaviour before any configuration: every channel on, Full off. */
export const isDefaultRouting = matrix =>
  (matrix?.channels || []).every(channel => channel.enabled) &&
  (matrix?.inventories || []).every(inventory => inventory.enabled === !inventory.fulfillment) &&
  !hasExceptions(matrix)

/**
 * Restores the default. There is no delete on the API, so existing exact
 * cells are rewritten with the default gate value instead of removed.
 */
export const restoreDefaultRouting = matrix => {
  const restored = {
    ...matrix,
    channels: (matrix?.channels || []).map(channel => ({...channel, enabled: true})),
    inventories: (matrix?.inventories || []).map(inventory => ({...inventory, enabled: !inventory.fulfillment})),
  }
  const keys = new Set([...Object.keys(matrix?.cells || {}), ...Object.keys(matrix?.companyCells || {})])
  const cells = {}
  keys.forEach(key => {
    const [inventoryId, channel] = key.split(':')
    cells[key] = gateEnabled(restored, Number(inventoryId), channel)
  })
  return {...restored, cells}
}

export const routingSummary = matrix => {
  const channels = matrix?.channels || []
  const inventories = matrix?.inventories || []
  const channelsOn = channels.filter(channel => channel.enabled).length
  const inventoriesOn = inventories.filter(inventory => inventory.enabled).length
  return {
    channelsOn,
    channelsTotal: channels.length,
    inventoriesOn,
    inventoriesTotal: inventories.length,
    // Nothing can reach the display: block saving (cell exceptions aside, a
    // fully closed gate is almost always a mistake).
    empty: (channels.length > 0 && channelsOn === 0) || (inventories.length > 0 && inventoriesOn === 0),
  }
}

const orderItems = order => {
  const items = order?.orderProducts || order?.order_products || order?.items || []
  return Array.isArray(items) ? items : []
}

const orderChannelOn = (matrix, channelKey) => {
  const channel = findChannel(matrix, channelKey)
  if (channel) return channel.enabled
  // Unknown channel while some channel is off: "only Mercado Livre" keeps
  // anything else out, mirroring the backend all-channels cell.
  return !(channelKey && (matrix.channels || []).some(entry => !entry.enabled))
}

/**
 * Conference display filter: an order shows when at least one item is
 * allowed (exact cell, else channel AND warehouse). Items without a
 * warehouse, and orders without items loaded, only depend on the channel.
 */
export const orderMatchesRouting = (order, matrix) => {
  if (!matrix) return true

  const channelKey = normalizeIntegrationKey(order?.app)
  const channelOn = orderChannelOn(matrix, channelKey)
  const items = orderItems(order)
  if (items.length === 0) return channelOn

  return items.some(item => {
    const warehouseId = entityId(item?.outInventory || item?.out_inventory)
    if (!warehouseId) return channelOn
    const override = channelKey ? cellOverride(matrix, warehouseId, channelKey) : null
    if (override !== null) return override
    return channelOn && findInventory(matrix, warehouseId)?.enabled !== false
  })
}
