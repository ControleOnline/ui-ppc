/*
 * Refresh policy of the orders display (ui-ppc#209, WebSocket shutdown).
 * Order/queue events (Firebase inbox or websocket, see ui-common websocketSharedRuntime) refresh the
 * list. No 20/30 s polling: only a slow safety recheck, plus one sync when realtime comes back
 * online (`websocket.summary.connected` is true over Firebase or the socket).
 */
export const ORDERS_SAFETY_REFRESH_MS = 5 * 60 * 1000

/** True on the offline -> online edge of the realtime summary. */
export const shouldSyncOnRealtimeReconnect = (wasConnected, isConnected) =>
  isConnected === true && wasConnected !== true
