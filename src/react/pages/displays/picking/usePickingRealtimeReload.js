import { useEffect, useRef } from 'react'

import { useStore } from '@store'
import { isOrdersMessageForCompany } from '../orders/conferenceAutoPrint'
import { createEventReloader, freshCompanyMessages } from './pickingPolling'

/**
 * "A separar" and "Embalados" follow the socket (ui-ppc#207): every orders message of this company
 * (new order, `order.updated`, shipment update) reloads the board and the summary. It reads the messages
 * in the same render as the auto print and delivery hooks, before they consume them.
 */
const usePickingRealtimeReload = ({ companyId, reloadBoard, reloadSummary }) => {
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
}

export default usePickingRealtimeReload
