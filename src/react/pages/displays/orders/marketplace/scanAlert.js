// Pure texts of the marketplace label flow (scan warnings and labels not released yet).
const t = (type, key) => global.t?.t('display', type, key)

/** Scan answer that must not be packed: unknown code, Full shipment, cancelled sale or parcel already sent. */
export const toScanAlert = (code, result) => ({
  code,
  reason: String(result?.reason || 'unknown_code'),
  orderIds: Array.isArray(result?.order_ids) && result.order_ids.length
    ? result.order_ids
    : result?.order_id ? [result.order_id] : [],
  // Blocked labels (shipped, cancelled) come with the shipment details since ui-ppc#73.
  shipment: result && (result.order_id || result.external_code) ? {
    order_id: result.order_id ?? null,
    external_code: result.external_code || '',
    mode: result.mode || '',
    receiver_name: result.receiver_name || '',
    zip_code: result.zip_code || '',
    products: Array.isArray(result.products) ? result.products : [],
  } : null,
})

// Cancelled sales and parcels that already left must stand out: shipping them is a real loss.
const BLOCKING_REASONS = new Set(['cancelled', 'already_shipped'])

const SCAN_ALERT_MESSAGES = {
  cancelled: 'orderCancelledDoNotShip',
  already_shipped: 'orderAlreadyShipped',
  not_a_label_shipment: 'fullOrderLogistics',
}

export const isBlockingScanAlert = alert => BLOCKING_REASONS.has(alert?.reason)

export const formatOrderIds = orderIds => orderIds.map(orderId => `#${orderId}`).join(' + ')

export const describeScanAlert = alert => {
  const messageKey = SCAN_ALERT_MESSAGES[alert.reason]
  if (!messageKey) {
    return `${t('label', 'code')} ${alert.code} ${t('message', 'codeNotPendingLabel')}`
  }

  if (alert.reason === 'not_a_label_shipment') {
    // "Pedido Full: a logística é do Mercado Livre (#123)" — nothing to check or pack here.
    const orders = alert.orderIds.length ? ` (${formatOrderIds(alert.orderIds)})` : ''
    return `${t('message', messageKey)}${orders}`
  }

  const orders = alert.orderIds.length ? `${t('label', 'order')} ${formatOrderIds(alert.orderIds)}: ` : ''
  return `${orders}${t('message', messageKey)}`
}

// Paid shipments whose label Mercado Livre does not release yet (NF-e missing or held until a date).
export const resolveWaitingCaption = waiting => {
  const parts = []
  const invoicePending = Number(waiting?.invoice_pending || 0)
  const buffered = Number(waiting?.buffered || 0)
  if (invoicePending) parts.push(`${invoicePending} ${t('label', 'waitingInvoice')}`)
  if (buffered) parts.push(`${buffered} ${t('label', 'waitingRelease')}`)
  return parts.join(' · ')
}

export const formatPackedAt = value => {
  const date = value ? new Date(String(value).replace(' ', 'T')) : null
  return date && !Number.isNaN(date.getTime())
    ? date.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
    : ''
}

/** State of the company option (edited on the Mercado Livre settings page). Null when the API does not say. */
export const resolveDanfeCaption = printDanfe => {
  if (printDanfe === null || printDanfe === undefined) return ''
  return t('message', printDanfe ? 'danfePrintedWithLabel' : 'danfeNotPrinted')
}
