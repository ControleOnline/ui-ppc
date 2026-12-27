import { useCallback, useEffect, useRef, useState } from 'react'

import { fetchAssistantSettings, scanAssistantCode } from './assistantApi'
import { DEFAULT_SETTINGS, isOfflineError, mergeSettings, normalizeScanResult } from './assistantRules'

/**
 * Settings of the company + app and the scan of one code (app-community#2141). `state` of the result:
 * idle | loading | found | notFound | offline | error. A newer scan always wins over an older answer.
 */
const useProductAssistant = ({ companyId, app, enabled = true }) => {
  const [settings, setSettings] = useState(() => mergeSettings({ ...DEFAULT_SETTINGS, app }))
  const [settingsLoaded, setSettingsLoaded] = useState(false)
  const [result, setResult] = useState({ state: 'idle', code: '', data: null })
  const requestRef = useRef(0)

  const reloadSettings = useCallback(async () => {
    if (!companyId || !app) return null
    try {
      const next = mergeSettings({ ...(await fetchAssistantSettings(companyId, app)), app })
      setSettings(next)
      return next
    } catch {
      // Without settings the assistant stays off (default), the app goes on.
      setSettings(mergeSettings({ ...DEFAULT_SETTINGS, app }))
      return null
    } finally {
      setSettingsLoaded(true)
    }
  }, [app, companyId])

  useEffect(() => {
    if (enabled) void reloadSettings()
  }, [enabled, reloadSettings])

  const scan = useCallback(async rawCode => {
    const code = String(rawCode || '').trim()
    if (!code || !companyId) return
    const request = ++requestRef.current
    setResult({ state: 'loading', code, data: null })
    try {
      const data = normalizeScanResult(await scanAssistantCode(companyId, code, app))
      if (request !== requestRef.current) return
      setResult({ state: data.found ? 'found' : 'notFound', code, data })
    } catch (error) {
      if (request !== requestRef.current) return
      setResult({ state: isOfflineError(error) ? 'offline' : 'error', code, data: null })
    }
  }, [app, companyId])

  const reset = useCallback(() => {
    requestRef.current += 1
    setResult({ state: 'idle', code: '', data: null })
  }, [])

  return { settings, settingsLoaded, reloadSettings, result, scan, reset }
}

export default useProductAssistant
