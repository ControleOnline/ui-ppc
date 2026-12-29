import { useCallback, useEffect, useRef, useState } from 'react'

import { useStore } from '@store'
import {
  appendPendingConferenceAutoPrintJob,
  buildConferenceAutoPrintMessageFingerprint,
  isOrdersMessageForCompany,
  isRelevantConferenceAutoPrintMessage,
  normalizeConferenceAutoPrintOrderId,
  removePendingConferenceAutoPrintJob,
} from '../orders/conferenceAutoPrint'
import { isShipmentUpdatedMessage } from './pickingDelivery'

const MAX_PROCESSED_EVENTS = 200

/**
 * Automatic order printing of the picking display (ui-ppc#83): new orders announced by the socket
 * become print jobs while the device toggle `display-auto-print-product` is on. The dispatcher
 * filters them by logistic type (Flex/agência only).
 */
const usePickingAutoPrint = ({ companyId, enabled }) => {
  const ordersStore = useStore('orders')
  const ordersActions = ordersStore.actions
  const ordersMessages = ordersStore?.getters?.messages
  const [jobs, setJobs] = useState([])
  const processedRef = useRef(new Set())

  useEffect(() => {
    if (!enabled || !companyId) return
    const messages = Array.isArray(ordersMessages) ? ordersMessages : []
    const mine = messages.filter(message => isOrdersMessageForCompany(message, companyId))
    if (!mine.length) return

    const fresh = mine
      .filter(isRelevantConferenceAutoPrintMessage)
      .map(message => ({
        fingerprint: buildConferenceAutoPrintMessageFingerprint(message),
        orderId: normalizeConferenceAutoPrintOrderId(message.order),
      }))
      .filter(entry => entry.orderId && !processedRef.current.has(entry.fingerprint))

    fresh.forEach(entry => processedRef.current.add(entry.fingerprint))
    while (processedRef.current.size > MAX_PROCESSED_EVENTS) {
      processedRef.current.delete(processedRef.current.values().next().value)
    }
    if (fresh.length) {
      setJobs(current => fresh.reduce((list, entry) => appendPendingConferenceAutoPrintJob(list, entry.orderId), current))
    }
    // Consumed: the order messages of this company are not read again (shipment updates are for "Entregas de hoje").
    ordersActions.setMessages(messages.filter(message => !isOrdersMessageForCompany(message, companyId) || isShipmentUpdatedMessage(message)))
  }, [companyId, enabled, ordersActions, ordersMessages])

  const settle = useCallback(orderId => setJobs(current => removePendingConferenceAutoPrintJob(current, orderId)), [])

  return { jobs: enabled ? jobs : [], settle }
}

export default usePickingAutoPrint
