const { createBoardPoller } = require('../../../../../react/pages/displays/picking/pickingPolling')
const { jest: jestApi } = require("@jest/globals")
const { describe, expect, it } = global

describe('picking board polling (ui-ppc#91)', () => {
  it('uses the display that loaded after the poller started', () => {
    jestApi.useFakeTimers()
    const load = jestApi.fn()
    let args = { companyId: 1, displayId: undefined }
    const poller = createBoardPoller({ getArgs: () => args, load, intervalMs: 30000 })

    jestApi.advanceTimersByTime(30000)
    expect(load).toHaveBeenLastCalledWith(1, undefined)

    args = { companyId: 1, displayId: 2 }
    jestApi.advanceTimersByTime(30000)
    expect(load).toHaveBeenLastCalledWith(1, 2)
    expect(load).toHaveBeenCalledTimes(2)

    poller.stop()
    jestApi.advanceTimersByTime(60000)
    expect(load).toHaveBeenCalledTimes(2)
    jestApi.useRealTimers()
  })

  it('does nothing without a company', () => {
    const load = jestApi.fn()
    const poller = createBoardPoller({ getArgs: () => ({ companyId: null, displayId: 2 }), load, intervalMs: 1000 })
    poller.run()
    expect(load).not.toHaveBeenCalled()
    poller.stop()
  })
})

describe('picking realtime reload (ui-ppc#207)', () => {
  const { createEventReloader, freshCompanyMessages } = require('../../../../../react/pages/displays/picking/pickingPolling')

  it('reloads once after a burst of order events', () => {
    jestApi.useFakeTimers()
    const reload = jestApi.fn()
    const reloader = createEventReloader({ reload, delayMs: 1500 })
    reloader.trigger()
    jestApi.advanceTimersByTime(1000)
    reloader.trigger()
    reloader.trigger()
    expect(reload).not.toHaveBeenCalled()
    jestApi.advanceTimersByTime(1500)
    expect(reload).toHaveBeenCalledTimes(1)
    reloader.trigger()
    reloader.stop()
    jestApi.advanceTimersByTime(5000)
    expect(reload).toHaveBeenCalledTimes(1)
    jestApi.useRealTimers()
  })

  it('takes only unseen messages of the company', () => {
    const seen = new WeakSet()
    const mine = { company: 1, event: 'order.updated', order: 10 }
    const other = { company: 2, event: 'order.updated', order: 11 }
    const isMine = message => message.company === 1
    expect(freshCompanyMessages([mine, other, null], seen, isMine)).toEqual([mine])
    expect(freshCompanyMessages([mine], seen, isMine)).toEqual([])
    expect(freshCompanyMessages(undefined, seen, isMine)).toEqual([])
  })
})

describe('picking safety reconciliation (ui-ppc#207)', () => {
  const { PICKING_RECONCILE_MS, isResume } = require('../../../../../react/pages/displays/picking/pickingPolling')

  it('is slow: no 30 s polling', () => {
    expect(PICKING_RECONCILE_MS).toBeGreaterThanOrEqual(5 * 60 * 1000)
  })

  it('reloads only when the app comes back to the foreground', () => {
    expect(isResume('background', 'active')).toBe(true)
    expect(isResume('inactive', 'active')).toBe(true)
    expect(isResume('active', 'active')).toBe(false)
    expect(isResume('active', 'background')).toBe(false)
    expect(isResume(undefined, 'active')).toBe(false)
  })
})
