// Mercado Livre Full: the marketplace stores, packs and ships the sale, so it has nothing to do
// in the shipping conference display (ui-ppc#31).
const FULL_STATUSES = new Set(['full', 'shipped by full'])

const parseOtherInformations = value => {
  if (!value) return {}
  if (typeof value === 'object') return value
  try {
    const parsed = JSON.parse(String(value))
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

export const isFulfillmentOrder = order => {
  if (!order || typeof order !== 'object') return false
  const shipment = parseOtherInformations(order.otherInformations)?.MercadoLivreShipment
  if (String(shipment?.logistic_type || '').toLowerCase() === 'fulfillment') return true

  return FULL_STATUSES.has(String(order?.status?.status || '').trim().toLowerCase())
}
