import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Platform, StyleSheet, TextInput } from 'react-native'

import { finalizeScan, NATIVE_SCAN_IDLE_MS, readScannerText, shouldRefocus } from './nativeScannerBuffer'

const REFOCUS_MS = 1000

/**
 * Native counterpart of useKeyboardScanner (ui-ppc#100): a keyboard-wedge (HID/Bluetooth) scanner types into the
 * focused field, so an invisible input keeps the focus, collects the burst and calls `onScan` on Enter (or when
 * the typing stops). It never takes the focus from another visible input (quantity, search). Web: renders nothing.
 */
const HiddenScannerInput = ({ onScan, enabled = true }) => {
  const inputRef = useRef(null)
  const timerRef = useRef(null)
  const onScanRef = useRef(onScan)
  const [value, setValue] = useState('')
  const valueRef = useRef('')
  const active = enabled && Platform.OS !== 'web'

  useEffect(() => {
    onScanRef.current = onScan
  }, [onScan])

  const update = useCallback(next => {
    valueRef.current = next
    setValue(next)
  }, [])

  const emit = useCallback(code => {
    if (code) onScanRef.current?.(code)
  }, [])

  const flush = useCallback(() => {
    clearTimeout(timerRef.current)
    const code = finalizeScan(valueRef.current)
    update('')
    emit(code)
  }, [emit, update])

  const onChangeText = useCallback(text => {
    clearTimeout(timerRef.current)
    const { code, rest } = readScannerText(text)
    if (code !== null) {
      update(rest)
      emit(code)
      if (rest) timerRef.current = setTimeout(flush, NATIVE_SCAN_IDLE_MS)
      return
    }
    update(rest)
    timerRef.current = setTimeout(flush, NATIVE_SCAN_IDLE_MS)
  }, [emit, flush, update])

  const refocus = useCallback(() => {
    const focused = TextInput.State?.currentlyFocusedInput?.() ?? null
    if (shouldRefocus({ focusedInput: focused, ownInput: inputRef.current })) inputRef.current?.focus?.()
  }, [])

  useEffect(() => {
    if (!active) return undefined
    const interval = setInterval(refocus, REFOCUS_MS)
    refocus()
    return () => {
      clearInterval(interval)
      clearTimeout(timerRef.current)
    }
  }, [active, refocus])

  if (!active) return null

  return (
    <TextInput
      ref={inputRef}
      accessible={false}
      importantForAccessibility="no"
      autoFocus
      autoCapitalize="none"
      autoCorrect={false}
      blurOnSubmit={false}
      caretHidden
      contextMenuHidden
      showSoftInputOnFocus={false}
      value={value}
      onChangeText={onChangeText}
      onSubmitEditing={flush}
      onBlur={() => setTimeout(refocus, 150)}
      style={styles.input}
    />
  )
}

const styles = StyleSheet.create({
  input: { position: 'absolute', left: 0, top: 0, width: 1, height: 1, opacity: 0.01, color: 'transparent' },
})

export default HiddenScannerInput
