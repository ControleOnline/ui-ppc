import { useEffect, useState } from 'react'

import { fetchMercadoLivreConnected } from './marketplaceShipmentsApi'

const connectedByCompany = new Map()

/** Whether the company has Mercado Livre connected; asked once per company and kept for the session. */
const useMercadoLivreConnected = (companyId, enabled) => {
  const key = companyId ? String(companyId) : ''
  const [connected, setConnected] = useState(() => (key ? connectedByCompany.get(key) === true : false))

  useEffect(() => {
    if (!enabled || !key) return undefined
    if (connectedByCompany.has(key)) {
      setConnected(connectedByCompany.get(key) === true)
      return undefined
    }

    let cancelled = false
    fetchMercadoLivreConnected(companyId)
      .then(value => {
        connectedByCompany.set(key, value)
        if (!cancelled) setConnected(value)
      })
      .catch(() => {
        if (!cancelled) setConnected(false)
      })
    return () => {
      cancelled = true
    }
  }, [companyId, enabled, key])

  return Boolean(enabled && key && connected)
}

export default useMercadoLivreConnected
