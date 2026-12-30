import { useEffect, useMemo, useRef, useState } from 'react'

import { useStore } from '@store'
import { isOrdersMessageForCompany } from '../orders/conferenceAutoPrint'
import { changeOfMessage, deliveryItems, isShipmentUpdatedMessage, shipmentMessageKey } from './pickingDelivery'

const MAX_PROCESSED = 200

/**
 * "Entregas de hoje" (ui-ppc#205): reads `delivery_today` of the summary and follows the realtime event
 * `marketplace.shipment.updated`: the card changes at once and the summary is reloaded behind it.
 * `consume`: remove the shipment messages from the store (when the auto print hook, which clears the
 * orders messages itself, is off).
 */
const usePickingDelivery = ({ companyId, summary, reloadSummary, consume }) => {
  const ordersStore = useStore('orders')
  const ordersActions = ordersStore.actions
  const ordersMessages = ordersStore?.getters?.messages
  const [changes, setChanges] = useState([])
  const processedRef = useRef(new Set())

  useEffect(() => {
    if (!companyId) return
    const messages = Array.isArray(ordersMessages) ? ordersMessages : []
    const mine = messages.filter(message => isShipmentUpdatedMessage(message) && isOrdersMessageForCompany(message, companyId))
    if (!mine.length) return
    const fresh = mine.filter(message => !processedRef.current.has(shipmentMessageKey(message)))
    fresh.forEach(message => processedRef.current.add(shipmentMessageKey(message)))
    while (processedRef.current.size > MAX_PROCESSED) {
      processedRef.current.delete(processedRef.current.values().next().value)
    }
    if (fresh.length) {
      setChanges(current => [...current, ...fresh.map(changeOfMessage)])
      void reloadSummary?.(false)
    }
    if (consume) ordersActions.setMessages(messages.filter(message => !mine.includes(message)))
  }, [companyId, consume, ordersActions, ordersMessages, reloadSummary])

  // A reloaded summary already carries what the events said.
  useEffect(() => { setChanges([]) }, [summary])

  return useMemo(() => deliveryItems(summary, changes), [summary, changes])
}

export default usePickingDelivery
