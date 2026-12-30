// Slow safety reload of the picking board (ui-ppc#91, ui-ppc#207). It reads the arguments when it fires,
// so it always uses the latest `displayId` (the display loads after the company). The list itself follows
// the realtime events; this only covers an event lost while the tablet was offline.

export const createBoardPoller = ({
  getArgs,
  load,
  intervalMs,
  setIntervalFn = setInterval,
  clearIntervalFn = clearInterval,
}) => {
  const run = () => {
    const args = getArgs()
    if (!args?.companyId) return undefined
    return load(args.companyId, args.displayId)
  }
  const handle = setIntervalFn(run, intervalMs)
  return { run, stop: () => clearIntervalFn(handle) }
}

// Realtime reload (ui-ppc#207): an order event of the company (new order, status change), delivered by
// Firebase or the socket, reloads the board and the summary. A burst of events reloads once.
export const PICKING_EVENT_RELOAD_DELAY_MS = 1500
// Safety reconciliation only (Kim 29/12: no 30 s polling, the events come by Firebase).
export const PICKING_RECONCILE_MS = 5 * 60 * 1000

// True when the app comes back to the foreground: the events missed meanwhile are read again.
export const isResume = (previousState, nextState) =>
  nextState === 'active' && Boolean(previousState) && previousState !== 'active'

export const createEventReloader = ({
  reload,
  delayMs = PICKING_EVENT_RELOAD_DELAY_MS,
  setTimeoutFn = setTimeout,
  clearTimeoutFn = clearTimeout,
}) => {
  let handle = null
  const trigger = () => {
    if (handle) clearTimeoutFn(handle)
    handle = setTimeoutFn(() => {
      handle = null
      reload()
    }, delayMs)
  }
  const stop = () => {
    if (handle) clearTimeoutFn(handle)
    handle = null
  }
  return { trigger, stop }
}

// Messages not seen before: the store keeps some messages (shipment updates) across renders.
export const freshCompanyMessages = (messages, seen, isForCompany) =>
  (Array.isArray(messages) ? messages : []).filter(message => {
    if (!message || typeof message !== 'object' || seen.has(message) || !isForCompany(message)) return false
    seen.add(message)
    return true
  })
