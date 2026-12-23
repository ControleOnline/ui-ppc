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
