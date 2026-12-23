// Pure helpers: which shipments (order ids) a picking group needs a label for (ui-ppc#84).

const toId = value => {
  const id = Number(String(value?.id ?? value?.['@id'] ?? value ?? '').replace(/\D+/g, ''))
  return Number.isFinite(id) && id > 0 ? id : null
}

export const normalizeOrderIds = values => {
  const list = Array.isArray(values) ? values : [values]
  return [...new Set(list.map(toId).filter(Boolean))]
}

const LINE_KEYS = ['lines', 'items', 'shipments', 'orders_list', 'order_lines']

const lineEntries = group => {
  if (!group || typeof group !== 'object') return []
  const direct = normalizeOrderIds(group.order_ids ?? group.orderIds ?? []).map(orderId => ({ orderId, shipmentId: '' }))
  const lines = LINE_KEYS.flatMap(key => (Array.isArray(group[key]) ? group[key] : []))
    .map(line => ({ orderId: toId(line?.order_id ?? line?.orderId), shipmentId: String(line?.shipment_id ?? line?.shipmentId ?? '').trim() }))
    .filter(entry => entry.orderId || entry.shipmentId)
  return [...direct, ...lines]
}

/**
 * Shipments of a picking group, one entry per shipment: the label is per shipment, so a pack with
 * several orders/products is one entry (`key` = shipment id, or the order id when there is none).
 */
export const groupShipments = group => {
  const seen = new Set()
  return lineEntries(group)
    .map(entry => ({ ...entry, key: entry.shipmentId ? `s${entry.shipmentId}` : `o${entry.orderId}` }))
    .filter(entry => (seen.has(entry.key) ? false : seen.add(entry.key)))
}

/** Order ids of a picking group (one per shipment). */
export const groupOrderIds = group => normalizeOrderIds(groupShipments(group).map(entry => entry.orderId))

/**
 * What the print button of a line sends: the shipments not printed yet in this session, or all of its
 * shipments again (`reprint`) once every one was printed. A shipment shared by several lines is
 * asked for once, whichever line is tapped.
 */
export const labelTargets = (group, printedKeys = []) => {
  const all = groupShipments(group).filter(entry => entry.orderId)
  const printed = new Set(printedKeys)
  const pending = all.filter(entry => !printed.has(entry.key))
  const chosen = pending.length ? pending : all
  return { orderIds: normalizeOrderIds(chosen.map(entry => entry.orderId)), keys: chosen.map(entry => entry.key), reprint: !pending.length && all.length > 0 }
}

/** Another product of the same shipment: `{items, shipmentId, others}` of the biggest pack of the line. */
export const buildPackInfo = (group, groups) => {
  let best = null
  groupShipments(group).forEach(shipment => {
    const others = (Array.isArray(groups) ? groups : []).filter(
      other => other?.key !== group?.key && groupShipments(other).some(entry => entry.key === shipment.key),
    )
    if (others.length && (!best || others.length + 1 > best.items)) {
      best = { items: others.length + 1, shipmentId: shipment.shipmentId || String(shipment.orderId || ''), others: others.map(other => other.name) }
    }
  })
  return best
}

export const packBadgeText = info =>
  info ? `Pacote com ${info.items} itens · envio ${String(info.shipmentId).slice(-4)}` : ''

/** Body of POST .../shipments/labels: all pending labels, or only those of `orderIds` (reprint). */
export const buildLabelsBody = (providerId, { selection, orderIds = null, printer = null }) => {
  const ids = Array.isArray(orderIds) ? orderIds.filter(Boolean) : []
  const device = String(printer?.device || '').trim()
  return {
    provider_id: providerId,
    // Specific shipments (the labels of one product) are always printed again.
    only_unprinted: ids.length ? false : selection !== 'all',
    ...(ids.length ? { order_ids: ids } : {}),
    format: 'pdf',
    // The app cannot render PDFs: the API rasterizes the labels and spools them for this printer (ui-ppc#91).
    ...(device ? { target: 'device', device } : {}),
  }
}

