import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AppState, Platform, StyleSheet, View } from 'react-native'
import { useIsFocused } from '@react-navigation/native'

import { useDisplayTheme } from '../../theme/displayTheme'
import { hasExpoCamera } from './CameraScanModal'
import CameraErrorBoundary from './CameraErrorBoundary'
import CameraTrouble from './CameraTrouble'
import { isCameraHeld, subscribeCameraHeld } from './cameraBusy'
import { CAMERA_STABLE_AFTER_MS, createCameraGuard, deliverScanSafely, resolveDefaultStorage } from './cameraGuard'
import { cameraFacingForMode, createScanDebouncer, EMBEDDED_BARCODE_TYPES, resolveDisplayCameraScan } from './embeddedCameraScan'

let expoCamera = null
try {
  expoCamera = require('expo-camera')
} catch {
  expoCamera = null
}

// Same object on every render: a new settings object made the native view reconfigure the scanner.
const BARCODE_SETTINGS = { barcodeTypes: EMBEDDED_BARCODE_TYPES }

/** False while the screen is not focused, the app is in background or the full screen camera is open. */
const useCameraWanted = () => {
  const focused = useIsFocused()
  const [foreground, setForeground] = useState(() => AppState.currentState !== 'background')
  const [held, setHeld] = useState(isCameraHeld)

  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => setForeground(state !== 'background'))
    return () => subscription?.remove?.()
  }, [])

  useEffect(() => {
    setHeld(isCameraHeld())
    return subscribeCameraHeld(setHeld)
  }, [])

  return focused && foreground && !held
}

const Reader = ({ facing, onScan, onTrouble, guard, styles, wanted }) => {
  const { CameraView, useCameraPermissions } = expoCamera
  const [permission, requestPermission] = useCameraPermissions()
  const debouncerRef = useRef(createScanDebouncer())
  const onScanRef = useRef(onScan)
  const stableTimerRef = useRef(null)

  useEffect(() => {
    onScanRef.current = onScan
  }, [onScan])

  // Asks once per attempt; a refusal shows the notice ("try again" asks again) instead of asking in a loop.
  const askedRef = useRef(false)
  useEffect(() => {
    if (!permission || permission.granted) return
    if (permission.canAskAgain === false) {
      onTrouble('cameraPermissionDenied')
      return
    }
    if (askedRef.current) {
      onTrouble('cameraPermissionNeeded')
      return
    }
    askedRef.current = true
    Promise.resolve()
      .then(() => requestPermission())
      .catch(() => onTrouble('cameraPermissionNeeded'))
  }, [onTrouble, permission, requestPermission])

  const granted = Boolean(permission?.granted)
  // "starting" is written before the native camera opens; it turns "stable" once the camera has run.
  // Released on purpose (not a crash): the record is cleared so the next start is not suspended.
  const running = granted && wanted
  useEffect(() => {
    if (!running) return undefined
    void guard.starting(facing)
    return () => {
      clearTimeout(stableTimerRef.current)
      void guard.clear()
    }
  }, [facing, guard, running])

  const handleReady = useCallback(() => {
    clearTimeout(stableTimerRef.current)
    stableTimerRef.current = setTimeout(() => void guard.stable(facing), CAMERA_STABLE_AFTER_MS)
  }, [facing, guard])

  const handleMountError = useCallback(() => {
    void guard.clear()
    onTrouble('cameraUnavailable')
  }, [guard, onTrouble])

  const handleBarcode = useCallback(result => {
    const code = String(result?.data ?? '').trim()
    if (!debouncerRef.current.accept(code)) return
    deliverScanSafely(onScanRef.current, code)
  }, [])

  // The permission state stays mounted while the preview is released, so it is not asked again.
  if (!running) return null

  return (
    <View pointerEvents="none" style={styles.box}>
      <CameraView
        barcodeScannerSettings={BARCODE_SETTINGS}
        facing={facing}
        onBarcodeScanned={handleBarcode}
        onCameraReady={handleReady}
        onMountError={handleMountError}
        style={StyleSheet.absoluteFill}
      />
    </View>
  )
}

/**
 * Small always-on camera in a corner of the conference (ui-ppc#77). Reads codes and hands them to `onScan`,
 * the handler the physical scanner uses. Only in the app; `deviceConfig` key display-camera-scan: off|front|back, on (front) when missing (ui-ppc#158).
 * A camera failure never takes the display down (ui-ppc#134): denied permission, mount errors and render
 * errors show a small notice with "try again" / "type the code", and a start that closed the app keeps the
 * camera off on the next start until the operator asks to try again.
 */
const EmbeddedCameraScanner = ({ deviceConfig, onScan, enabled = true }) => {
  const facing = cameraFacingForMode(resolveDisplayCameraScan(deviceConfig))
  const active = Boolean(enabled && facing && Platform.OS !== 'web' && hasExpoCamera() && typeof onScan === 'function')
  const { ppcColors } = useDisplayTheme()
  const styles = useMemo(() => createStyles(ppcColors), [ppcColors])
  const guard = useMemo(() => createCameraGuard(resolveDefaultStorage()), [])
  // 'checking' until the guard is read, then null (camera on) or the reason it is off.
  const [trouble, setTrouble] = useState('checking')
  const [attempt, setAttempt] = useState(0)
  const wanted = useCameraWanted()

  useEffect(() => {
    if (!active) return undefined
    let alive = true
    void guard.interrupted().then(interrupted => {
      if (alive) setTrouble(interrupted ? 'cameraSuspended' : null)
    })
    return () => {
      alive = false
    }
  }, [active, guard])

  const onTrouble = useCallback(reason => setTrouble(reason || 'cameraFailed'), [])
  const retry = useCallback(() => {
    void guard.clear()
    setTrouble(null)
    setAttempt(current => current + 1)
  }, [guard])
  const typeCode = useCallback(code => deliverScanSafely(onScan, code), [onScan])

  if (!active || trouble === 'checking') return null
  if (trouble) {
    return <CameraTrouble compact onRetry={retry} onTypeCode={typeCode} ppcColors={ppcColors} reason={trouble} />
  }

  return (
    <CameraErrorBoundary
      onError={() => {
        void guard.clear()
        setTrouble('cameraFailed')
      }}
      renderFallback={() => null}
      resetKey={`${facing}-${attempt}`}
    >
      <Reader key={`${facing}-${attempt}`} facing={facing} guard={guard} onScan={onScan} onTrouble={onTrouble} styles={styles} wanted={wanted} />
    </CameraErrorBoundary>
  )
}

const createStyles = ppcColors =>
  StyleSheet.create({
    box: {
      position: 'absolute',
      right: 12,
      bottom: 12,
      width: 120,
      height: 90,
      borderRadius: 10,
      overflow: 'hidden',
      backgroundColor: ppcColors.cardBg,
      opacity: 0.9,
    },
  })

export default EmbeddedCameraScanner
