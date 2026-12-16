import { useCallback, useEffect, useRef } from 'react'
import { Platform } from 'react-native'

import { normalizeScanCode } from './orderConference'

// Keyboard-wedge scanners type the whole code in a burst and usually end it with Enter.
const SCAN_IDLE_TIMEOUT_MS = 90
const SCAN_MIN_LENGTH = 3
const SCAN_MAX_TOTAL_MS = 700
const SCAN_MAX_AVERAGE_INTERVAL_MS = 70
const SCAN_FOCUS_GUARD_MS = 1000

const isEditableTarget = target => {
  const tagName = String(target?.tagName || '').toUpperCase()
  return tagName === 'INPUT' || tagName === 'TEXTAREA' || Boolean(target?.isContentEditable)
}

/**
 * Listens to the window keyboard (web only) and calls `onScan` with codes that were typed fast
 * enough to come from a barcode/QR scanner. `ignoreEditableTargets` leaves keys typed into
 * inputs alone, for screens where the operator also types in filters.
 */
const useKeyboardScanner = (onScan, { enabled = true, ignoreEditableTargets = false } = {}) => {
  const onScanRef = useRef(onScan)
  const bufferRef = useRef('')
  const startedAtRef = useRef(0)
  const lastInputAtRef = useRef(0)
  const finalizeTimeoutRef = useRef(null)

  useEffect(() => {
    onScanRef.current = onScan
  }, [onScan])

  const clearScanBuffer = useCallback(() => {
    bufferRef.current = ''
    startedAtRef.current = 0
    lastInputAtRef.current = 0
    if (finalizeTimeoutRef.current) {
      clearTimeout(finalizeTimeoutRef.current)
      finalizeTimeoutRef.current = null
    }
  }, [])

  const finalizeBufferedScan = useCallback(() => {
    const scannedCode = normalizeScanCode(bufferRef.current)
    const startedAt = Number(startedAtRef.current || 0)
    const lastInputAt = Number(lastInputAtRef.current || 0)
    clearScanBuffer()

    if (!scannedCode || scannedCode.length < SCAN_MIN_LENGTH) return

    const totalDuration = Math.max(lastInputAt - startedAt, 0)
    const averageInterval =
      scannedCode.length > 1 ? totalDuration / (scannedCode.length - 1) : totalDuration
    const looksLikeScannerInput =
      totalDuration <= SCAN_MAX_TOTAL_MS ||
      averageInterval <= SCAN_MAX_AVERAGE_INTERVAL_MS

    if (looksLikeScannerInput) {
      onScanRef.current?.(scannedCode)
    }
  }, [clearScanBuffer])

  useEffect(() => {
    if (
      !enabled ||
      Platform.OS !== 'web' ||
      typeof window === 'undefined' ||
      !window.addEventListener
    ) {
      clearScanBuffer()
      return undefined
    }

    const scheduleFinalize = () => {
      if (finalizeTimeoutRef.current) clearTimeout(finalizeTimeoutRef.current)
      finalizeTimeoutRef.current = setTimeout(finalizeBufferedScan, SCAN_IDLE_TIMEOUT_MS)
    }

    const handleKeyDown = event => {
      if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) {
        return
      }

      if (ignoreEditableTargets && isEditableTarget(event.target)) {
        return
      }

      const key = String(event.key || '')
      const now = Date.now()

      if (key === 'Enter') {
        if (bufferRef.current) {
          event.preventDefault()
          finalizeBufferedScan()
        }
        return
      }

      if (key.length !== 1) return

      if (lastInputAtRef.current && now - lastInputAtRef.current > SCAN_IDLE_TIMEOUT_MS) {
        clearScanBuffer()
      }

      if (!startedAtRef.current) {
        startedAtRef.current = now
      }

      bufferRef.current += key
      lastInputAtRef.current = now
      scheduleFinalize()
    }

    window.addEventListener('keydown', handleKeyDown, true)

    // Keyboard focus inside an iframe (the label print frame, an embedded page) or on a window
    // left in the background never reaches this listener: the scanner would look dead (ui-ppc#31).
    const keepScannerFocus = () => {
      const activeElement = typeof document !== 'undefined' ? document.activeElement : null
      if (String(activeElement?.tagName || '').toUpperCase() === 'IFRAME') {
        activeElement.blur?.()
      }
      if (document.visibilityState !== 'hidden' && !document.hasFocus?.()) {
        window.focus?.()
      }
    }
    const focusGuard = setInterval(keepScannerFocus, SCAN_FOCUS_GUARD_MS)
    window.addEventListener('focus', keepScannerFocus)
    // A TV coming back from standby or a page restored from cache (ui-ppc#35).
    window.addEventListener('pageshow', keepScannerFocus)
    document.addEventListener?.('visibilitychange', keepScannerFocus)
    keepScannerFocus()

    return () => {
      window.removeEventListener('keydown', handleKeyDown, true)
      window.removeEventListener('focus', keepScannerFocus)
      window.removeEventListener('pageshow', keepScannerFocus)
      document.removeEventListener?.('visibilitychange', keepScannerFocus)
      clearInterval(focusGuard)
      clearScanBuffer()
    }
  }, [clearScanBuffer, enabled, finalizeBufferedScan, ignoreEditableTargets])
}

export default useKeyboardScanner
