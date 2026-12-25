import React, { useCallback, useEffect, useMemo, useRef } from 'react'
import { Platform, StyleSheet, Text, View } from 'react-native'

import { useDisplayTheme } from '../../theme/displayTheme'
import { hasExpoCamera } from './CameraScanModal'
import { cameraFacingForMode, createScanDebouncer, EMBEDDED_BARCODE_TYPES, resolveDisplayCameraScan } from './embeddedCameraScan'
import { scannerText } from './scannerTexts'

let expoCamera = null
try {
  expoCamera = require('expo-camera')
} catch {
  expoCamera = null
}

const Reader = ({ facing, onScan }) => {
  const { CameraView, useCameraPermissions } = expoCamera
  const { ppcColors } = useDisplayTheme()
  const styles = useMemo(() => createStyles(ppcColors), [ppcColors])
  const [permission, requestPermission] = useCameraPermissions()
  const debouncerRef = useRef(createScanDebouncer())
  const onScanRef = useRef(onScan)

  useEffect(() => {
    onScanRef.current = onScan
  }, [onScan])

  useEffect(() => {
    if (permission && !permission.granted && permission.canAskAgain !== false) void requestPermission()
  }, [permission, requestPermission])

  const handleBarcode = useCallback(result => {
    const code = String(result?.data ?? '').trim()
    if (!debouncerRef.current.accept(code)) return
    onScanRef.current?.(code)
  }, [])

  if (!permission?.granted) {
    return permission && permission.canAskAgain === false ? (
      <View pointerEvents="none" style={styles.notice}>
        <Text style={styles.noticeText}>{scannerText('message', 'cameraPermissionNeeded')}</Text>
      </View>
    ) : null
  }

  return (
    <View pointerEvents="none" style={styles.box}>
      <CameraView
        barcodeScannerSettings={{ barcodeTypes: EMBEDDED_BARCODE_TYPES }}
        facing={facing}
        onBarcodeScanned={handleBarcode}
        style={StyleSheet.absoluteFill}
      />
    </View>
  )
}

/**
 * Small always-on camera in a corner of the conference (ui-ppc#77). Reads codes and hands them to `onScan`,
 * the handler the physical scanner uses. Only in the app; `deviceConfig` key display-camera-scan: off|front|back.
 */
const EmbeddedCameraScanner = ({ deviceConfig, onScan, enabled = true }) => {
  const facing = cameraFacingForMode(resolveDisplayCameraScan(deviceConfig))
  if (!enabled || !facing || Platform.OS === 'web' || !hasExpoCamera() || typeof onScan !== 'function') return null
  return <Reader facing={facing} onScan={onScan} />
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
    notice: {
      position: 'absolute',
      right: 12,
      bottom: 12,
      maxWidth: 220,
      padding: 8,
      borderRadius: 8,
      backgroundColor: ppcColors.cardBg,
    },
    noticeText: { color: ppcColors.textSecondary, fontSize: 12 },
  })

export default EmbeddedCameraScanner
