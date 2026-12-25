// Header counter of the shipping conference (ui-ppc#72, Design/UX prototype accepted).
// Business rule: the number is the `total` of GET .../mercadolivre/shipments/pending, the same source the
// labels modal and the print use. It used to be the orders total of the display status, so shipments that
// Mercado Livre had already shipped kept counting until somebody scanned them (8 shown, 0 to print).
// A stale number is never shown as if it were current: while loading it is a skeleton, on error "—".

export const SUMMARY_STATUS_LOADING = 'loading'
export const SUMMARY_STATUS_READY = 'ready'
export const SUMMARY_STATUS_ERROR = 'error'

export const COUNTER_STATE_LOADING = 'loading'
export const COUNTER_STATE_ERROR = 'error'
export const COUNTER_STATE_EMPTY = 'empty'
export const COUNTER_STATE_COUNT = 'count'

const toCount = value => {
  const parsed = Number(value || 0)
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 0
}

/** `{state, value, labelKey}`: `labelKey` is the `display` translation key shown next to the number. */
export const resolveShipmentCounter = ({ summary, status }) => {
  if (status === SUMMARY_STATUS_ERROR) {
    return { state: COUNTER_STATE_ERROR, value: '—', labelKey: 'shipmentsToPack' }
  }
  if (status !== SUMMARY_STATUS_READY) {
    return { state: COUNTER_STATE_LOADING, value: null, labelKey: 'shipmentsToPack' }
  }
  const total = toCount(summary?.total)
  if (total === 0) return { state: COUNTER_STATE_EMPTY, value: 0, labelKey: 'nothingToPack' }
  return { state: COUNTER_STATE_COUNT, value: total, labelKey: total === 1 ? 'shipmentToPack' : 'shipmentsToPack' }
}
