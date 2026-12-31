const fs = require('fs')
const path = require('path')
const {
  ORDERS_SAFETY_REFRESH_MS,
  shouldSyncOnRealtimeReconnect,
} = require('../../../../../react/pages/displays/orders/ordersRealtimeRefresh')
const { describe, expect, it } = global

const source = fs.readFileSync(
  path.join(__dirname, '../../../../../react/pages/displays/orders/index.js'),
  'utf8',
)

describe('orders display refresh policy (ui-ppc#209, WebSocket shutdown)', () => {
  it('only rechecks every 5 minutes; events drive the list', () => {
    expect(ORDERS_SAFETY_REFRESH_MS).toBe(5 * 60 * 1000)
    expect(source).toContain("refreshOrders('interval', 'safety-recheck')")
    expect(source).toContain('}, ORDERS_SAFETY_REFRESH_MS)')
    expect(source).not.toMatch(/websocketConnected \? 30000 : 20000/)
    expect(source).not.toContain('connected-poll')
    expect(source).not.toContain('fallback-poll')
    expect(source).toContain("refreshOrdersRef.current('socket', refreshSources.join('+'))")
  })

  it('keeps the scheduled reload when consuming the messages re-runs the effect', () => {
    const start = source.indexOf('if (!hasQueueRefreshMessage && !hasOrderRefreshMessage)')
    const effect = source.slice(start, source.indexOf('])', source.indexOf('}, 220)', start)))
    expect(effect).toContain('realtimeRefreshTimeoutRef.current = setTimeout(')
    expect(effect).not.toMatch(/return \(\) =>/)
    expect(source).toContain('useEffect(() => () => clearTimeout(realtimeRefreshTimeoutRef.current), [])')
  })

  it('syncs once when realtime (Firebase or socket) comes back online', () => {
    expect(shouldSyncOnRealtimeReconnect(false, true)).toBe(true)
    expect(shouldSyncOnRealtimeReconnect(undefined, true)).toBe(true)
    expect(shouldSyncOnRealtimeReconnect(true, true)).toBe(false)
    expect(shouldSyncOnRealtimeReconnect(true, false)).toBe(false)
    expect(shouldSyncOnRealtimeReconnect(false, false)).toBe(false)
    expect(source).toContain("refreshOrders('socket', 'reconnected-sync')")
  })
})
