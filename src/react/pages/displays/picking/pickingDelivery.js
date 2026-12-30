// Pure rules of "Entregas de hoje" of the picking display (CON-1814, ui-ppc#205): the cards come from
// `delivery_today` of the shipping summary; the realtime event `marketplace.shipment.updated` (store `orders`)
// changes the status of a card at once, and a delivered/cancelled shipment leaves the list.
export const SHIPMENT_UPDATED_EVENT = 'marketplace.shipment.updated'
const CLOSED_STATUSES = ['delivered', 'cancelled']

const text = value => String(value ?? '').trim()
const ids = values => (Array.isArray(values) ? values : [values]).map(Number).filter(Boolean)

export const isShipmentUpdatedMessage = message =>
  text(message?.store) === 'orders' && text(message?.event) === SHIPMENT_UPDATED_EVENT

/** Same message is never applied twice (the store keeps what it received until consumed). */
export const shipmentMessageKey = message =>
  [message?.shipment_id, message?.status, message?.substatus, message?.sentAt].map(text).join('|')

const rowOrderIds = row => ids([row?.order_id, ...(Array.isArray(row?.order_ids) ? row.order_ids : [])])

const rowMatches = (row, change) => {
  if (change.shipmentId && text(row?.shipment_id) === change.shipmentId) return true
  const mine = rowOrderIds(row)
  return change.orderIds.some(id => mine.includes(id))
}

/** What an event says about a card: new status/label and whether the shipment is closed. */
export const changeOfMessage = message => ({
  shipmentId: text(message?.shipment_id),
  orderIds: ids([message?.order, ...(Array.isArray(message?.order_ids) ? message.order_ids : [])]),
  status: text(message?.status),
  deliveryStatus: text(message?.delivery_status),
  deliveryLabel: text(message?.delivery_label),
  closed: message?.closed === true || CLOSED_STATUSES.includes(text(message?.status)),
})

export const isDeliveryClosed = row => CLOSED_STATUSES.includes(text(row?.status))

/**
 * Cards of the list: the API rows with the realtime changes laid over them; delivered or cancelled is off.
 * `changes` = list of `changeOfMessage` results, oldest first.
 */
export const deliveryItems = (summary, changes = []) => {
  const rows = Array.isArray(summary?.deliveryToday) ? summary.deliveryToday : []
  return rows
    .map(row => {
      const applied = changes.filter(change => rowMatches(row, change)).pop()
      if (!applied) return row
      return {
        ...row,
        status: applied.status || row.status,
        delivery_status: applied.deliveryStatus || row.delivery_status,
        delivery_label: applied.deliveryLabel || row.delivery_label,
        closed: applied.closed,
      }
    })
    .filter(row => !row.closed && !isDeliveryClosed(row))
    .map(row => ({
      key: text(row.shipment_id) || `order-${row.order_id}`,
      orderId: Number(row.order_id || 0) || null,
      orderNumber: text(row.external_code) || text(row.order_id),
      receiver: text(row.receiver_name),
      channel: row.channel || '',
      mode: text(row.mode),
      deliveryStatus: text(row.delivery_status),
      label: text(row.delivery_label),
      products: (Array.isArray(row.products) ? row.products : []).map(product => ({
        name: product?.name || '',
        variation: product?.variation || '',
        quantity: Number(product?.quantity || 0),
      })),
    }))
}
