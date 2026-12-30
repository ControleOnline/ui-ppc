// Polling of the picking board (ui-ppc#91). The interval used to keep the `displayId` of the render that
// created it: the display loads after the company, so every 30 s poll asked for `display_id=` (empty).
// The poller reads the arguments when it fires, so it always uses the latest ones.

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

// Realtime reload (ui-ppc#207): an order event of the company (new order, status change) reloads the
// board and the summary at once instead of waiting for the 30 s poll. A burst of events reloads once.
export const PICKING_EVENT_RELOAD_DELAY_MS = 1500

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
