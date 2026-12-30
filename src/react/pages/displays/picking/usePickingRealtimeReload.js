import { useEffect, useRef } from 'react'
import { AppState } from 'react-native'

import { useStore } from '@store'
import { isOrdersMessageForCompany } from '../orders/conferenceAutoPrint'
import { PICKING_RECONCILE_MS, createBoardPoller, createEventReloader, freshCompanyMessages, isResume } from './pickingPolling'

/**
 * "A separar" and "Embalados" follow the realtime events (ui-ppc#207): every orders message of this company
 * (order.created, order.updated, shipment update) reloads the board and the summary. The messages come by
 * Firebase (the API writes each socket event to the device inbox too) or by the socket, through the same
 * store. It reads them in the same render as the auto print and delivery hooks, before they consume them.
 * No periodic polling: only a safety reload when the app comes back to the foreground and every 5 min.
 */
const usePickingRealtimeReload = ({ companyId, reloadBoard, reloadSummary, isBackground = null, reconcileMs = PICKING_RECONCILE_MS }) => {
  const ordersMessages = useStore('orders')?.getters?.messages
  const seenRef = useRef(new WeakSet())
  const reloadRef = useRef(null)
  reloadRef.current = () => {
    void reloadBoard?.()
    void reloadSummary?.(false)
  }
  const reloaderRef = useRef(null)
  if (!reloaderRef.current) reloaderRef.current = createEventReloader({ reload: () => reloadRef.current?.() })

  useEffect(() => () => reloaderRef.current?.stop(), [])

  useEffect(() => {
    if (!companyId) return
    const fresh = freshCompanyMessages(ordersMessages, seenRef.current, message => isOrdersMessageForCompany(message, companyId))
    if (fresh.length) reloaderRef.current.trigger()
  }, [companyId, ordersMessages])

  // Safety reconciliation: back to the foreground, and a slow timer while on screen.
  useEffect(() => {
    if (!companyId) return undefined
    let appState = AppState.currentState
    const subscription = AppState.addEventListener?.('change', nextState => {
      if (isResume(appState, nextState)) reloaderRef.current.trigger()
      appState = nextState
    })
    const reconciler = createBoardPoller({
      getArgs: () => (isBackground?.() ? null : { companyId }),
      load: () => reloadRef.current?.(),
      intervalMs: reconcileMs,
    })
    return () => {
      reconciler.stop()
      subscription?.remove?.()
    }
  }, [companyId, isBackground, reconcileMs])
}

export default usePickingRealtimeReload
