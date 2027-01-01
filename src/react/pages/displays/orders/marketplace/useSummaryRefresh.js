import { useEffect } from 'react'
import { AppState } from 'react-native'

// The label count is read again every minute (ui-ppc#72): it used to load once, so the badge kept
// counting shipments that had already left until one of them was scanned.
export const SUMMARY_REFRESH_MS = 60000

// What is already stored shows up at once; the sync with Mercado Livre (slower) refreshes it next.
// `refreshMs` 0: no periodic read; the screen reloads the summary on realtime events (picking, ui-ppc#207).
const useSummaryRefresh = ({ active, reloadSummary, refreshMs = SUMMARY_REFRESH_MS }) => {
  useEffect(() => {
    if (!active) return undefined
    void reloadSummary(false).then(() => reloadSummary(true))
    if (!refreshMs) return undefined
    const interval = setInterval(() => {
      if (AppState.currentState !== 'background') void reloadSummary(false)
    }, refreshMs)
    return () => clearInterval(interval)
  }, [active, reloadSummary, refreshMs])
}

export default useSummaryRefresh
