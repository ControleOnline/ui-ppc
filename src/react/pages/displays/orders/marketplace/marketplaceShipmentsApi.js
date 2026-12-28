import { api } from '@controleonline/ui-common/src/api'
import { buildLabelsBody } from './labelOrderIds'

const SHIPMENTS_ENDPOINT = '/marketplace/integrations/mercadolivre/shipments'
const HTTP_NOT_FOUND = 404

export const LABEL_SELECTION_UNPRINTED = 'unprinted'
export const LABEL_SELECTION_ALL = 'all'
export const LABEL_LAYOUT_A4 = 'a4'
export const LABEL_LAYOUT_THERMAL = 'thermal'
export const LABEL_DESTINATION_BROWSER = 'browser'

/** Day's shipments that use a printed label: `{total, unprinted, by_mode, shipments}`. */
export const fetchPendingShipments = (providerId, { refresh = true } = {}) =>
  api.fetch(`${SHIPMENTS_ENDPOINT}/pending`, {
    params: {
      provider_id: providerId,
      ...(refresh ? {} : { refresh: 0 }),
    },
  })

/** Label PDFs (10x15 pages) for the pending shipments; the API marks them as printed. */
export const requestShipmentLabels = (providerId, options) =>
  api.fetch(`${SHIPMENTS_ENDPOINT}/labels`, {
    method: 'POST',
    body: buildLabelsBody(providerId, options),
  })

/**
 * Resolves a scanned label (shipment barcode, Flex QR or DANFE key) to its order.
 * The API answers 404 with `{found: false, reason}` for codes that are not marketplace labels.
 */
export const scanShipmentCode = async (providerId, code) => {
  try {
    return await api.fetch(`${SHIPMENTS_ENDPOINT}/scan`, {
      params: { provider_id: providerId, code },
    })
  } catch (error) {
    if (Number(error?.status) === HTTP_NOT_FOUND && error?.body && typeof error.body === 'object') {
      return error.body
    }
    throw error
  }
}

export const markShipmentPacked = (providerId, orderId) =>
  api.fetch(`${SHIPMENTS_ENDPOINT}/${orderId}/packed`, {
    method: 'POST',
    body: { provider_id: providerId },
  })

/** Whether the company has a Mercado Livre account connected (the conference turns into products). */
export const fetchMercadoLivreConnected = async providerId => {
  const detail = await api.fetch('/marketplace/integrations/mercadolivre/detail', {
    params: { provider_id: providerId },
  })
  const userId = String(detail?.configs?.['mercado-livre-user-id'] || '').trim()
  return userId !== ''
}

/** Jobs still waiting in the spool of a printer (Bluetooth MAC / device id), oldest first (ui-ppc#162). */
export const fetchPrintQueue = async printerDevice => {
  const device = String(printerDevice || '').trim()
  if (!device) return []
  const answer = await api.fetch('/spools', { params: { 'device.device': device, 'order[id]': 'asc', itemsPerPage: 50 } })
  const rows = Array.isArray(answer) ? answer : answer?.['hydra:member'] || answer?.member || []
  return rows.map(row => ({ id: row.id, registerDate: row.registerDate || null, status: String(row.status?.status || '').toLowerCase() }))
}
