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

/** Order ids of a picking group: `order_ids`, or the `order_id` of each line/shipment it carries. */
export const groupOrderIds = group => {
  if (!group || typeof group !== 'object') return []
  const direct = normalizeOrderIds(group.order_ids ?? group.orderIds ?? [])
  if (direct.length) return direct
  const fromLines = LINE_KEYS.flatMap(key =>
    Array.isArray(group[key]) ? group[key].map(line => line?.order_id ?? line?.orderId) : [],
  )
  return normalizeOrderIds(fromLines)
}

/** Body of POST .../shipments/labels: all pending labels, or only those of `orderIds` (reprint). */
export const buildLabelsBody = (providerId, { selection, orderIds = null }) => {
  const ids = Array.isArray(orderIds) ? orderIds.filter(Boolean) : []
  return {
    provider_id: providerId,
    // Specific shipments (the labels of one product) are always printed again.
    only_unprinted: ids.length ? false : selection !== 'all',
    ...(ids.length ? { order_ids: ids } : {}),
    format: 'pdf',
  }
}

