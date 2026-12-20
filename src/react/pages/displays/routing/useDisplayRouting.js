import {useCallback, useEffect, useState} from 'react'
import {fetchDisplayRouting, saveDisplayRouting} from '../displayRoutingApi'

// Load/edit/save state of the display routing card (ui-ppc#55).
// status: 'idle' (type without routing) | 'loading' | 'error' | 'ready'.
export default function useDisplayRouting({enabled, providerId, displayId}) {
  const [status, setStatus] = useState('idle')
  const [matrix, setMatrix] = useState(null)
  const [reloadToken, setReloadToken] = useState(0)

  useEffect(() => {
    if (!enabled || !providerId) {
      setStatus('idle')
      return undefined
    }
    let cancelled = false
    setStatus('loading')
    fetchDisplayRouting(providerId, displayId)
      .then(loaded => {
        if (cancelled) return
        setMatrix(loaded)
        setStatus('ready')
      })
      .catch(() => {
        if (!cancelled) setStatus('error')
      })
    return () => {
      cancelled = true
    }
  }, [enabled, providerId, displayId, reloadToken])

  const retry = useCallback(() => setReloadToken(token => token + 1), [])

  // Keeps the edited choices on failure: the caller decides what to show.
  const save = useCallback(
    async savedDisplayId => {
      if (status !== 'ready' || !matrix) return null
      const saved = await saveDisplayRouting(providerId, savedDisplayId, matrix)
      setMatrix(saved)
      return saved
    },
    [matrix, providerId, status],
  )

  return {status, matrix, setMatrix, retry, save, active: enabled && status === 'ready' && Boolean(matrix)}
}
