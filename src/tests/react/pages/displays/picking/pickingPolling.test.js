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
