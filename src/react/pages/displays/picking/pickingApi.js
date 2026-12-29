import { api } from '@controleonline/ui-common/src/api'

// Picking (separação) of the pending marketplace shipments, api-platform-integration#274.
const PICKING_ENDPOINT = '/marketplace/picking'

/** `{groups, totals}`: products of the pending shipments grouped by product + variation. */
export const fetchPickingBoard = (providerId, displayId) =>
  api.fetch(PICKING_ENDPOINT, { params: { provider_id: providerId, display_id: displayId || undefined } })

/** `{found, group}` | `{found, choices}` | `{found: false, reason: 'unknown_code' | 'not_in_list', product}`. */
export const scanPickingCode = (providerId, code, displayId) =>
  api.fetch(`${PICKING_ENDPOINT}/scan`, { params: { provider_id: providerId, code, display_id: displayId || undefined } })

/** Adds (negative: takes back) a picked quantity; the same idempotency key never counts twice. */
export const recordPicked = (providerId, { key, quantity, idempotencyKey, device, displayId }) =>
  api.fetch(`${PICKING_ENDPOINT}/pick`, {
    method: 'POST',
    body: { provider_id: providerId, key, quantity, idempotency_key: idempotencyKey, device, display_id: displayId || undefined },
  })

/** Teaches a scanned code to a product of the list: the next scan opens it directly. */
export const learnPickingBarcode = (providerId, { key, code, displayId }) =>
  api.fetch(`${PICKING_ENDPOINT}/barcode`, {
    method: 'POST',
    body: { provider_id: providerId, key, code, display_id: displayId || undefined },
  })

export const newIdempotencyKey = () =>
  `pk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`

/**
 * "Reconferir": back to "A separar". `orderId` sends the whole shipment (unpacked, nothing picked), `key`
 * only the picking of that product. Sending it again changes nothing.
 */
export const recheckPicking = (providerId, { orderId, key, device, displayId }) =>
  api.fetch(`${PICKING_ENDPOINT}/recheck`, {
    method: 'POST',
    body: {
      provider_id: providerId,
      ...(orderId ? { order_id: orderId } : { key }),
      device,
      display_id: displayId || undefined,
    },
  })
