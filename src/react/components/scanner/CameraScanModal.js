import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ActivityIndicator, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native'

import { useDisplayTheme } from '../../theme/displayTheme'
import { browserHasBarcodeDetector, browserHasCameraApi, webCameraFrameState } from './cameraSupport'
import { scannerText } from './scannerTexts'
import WebBarcodeCamera from './WebBarcodeCamera'
import { otherCameraFacing } from './embeddedCameraScan'
import CameraErrorBoundary from './CameraErrorBoundary'
import CameraTrouble from './CameraTrouble'
import { deliverScanSafely } from './cameraGuard'
import { holdCamera } from './cameraBusy'
import useModalInsetPadding from '@controleonline/ui-ppc/src/react/utils/useModalInsetPadding'

// Camera reading of product codes and marketplace labels (app-community#2057). In the app it is
// expo-camera (every barcode type); on the web WebBarcodeCamera (BarcodeDetector, or ZXing where the
// browser has none, ui-ppc#74), and expo-camera's QR-only web reader only without getUserMedia.
let expoCamera = null
try {
  expoCamera = require('expo-camera')
} catch {
  expoCamera = null
}

export const NATIVE_BARCODE_TYPES = ['qr', 'code128', 'code39', 'ean13', 'ean8', 'itf14', 'upc_a', 'upc_e', 'pdf417', 'datamatrix']

export const hasExpoCamera = () => Boolean(expoCamera?.CameraView && expoCamera?.useCameraPermissions)

/** 'native' | 'web-detector' | 'web-qr' | null: how this device reads codes with the camera. */
// Web: any browser with getUserMedia uses WebBarcodeCamera, which falls back to ZXing when there is no
// BarcodeDetector (iPhone, ui-ppc#74); expo-camera's QR-only web reader stays only as a last resort.
export const resolveCameraMode = () => {
  if (Platform.OS !== 'web') return hasExpoCamera() ? 'native' : null
  if (browserHasBarcodeDetector() || browserHasCameraApi()) return 'web-detector'
  return hasExpoCamera() ? 'web-qr' : null
}

const NATIVE_BARCODE_SETTINGS = { barcodeTypes: NATIVE_BARCODE_TYPES }

const ExpoCameraReader = ({ visible, onCode, onTrouble, facing }) => {
  const { CameraView, useCameraPermissions } = expoCamera
  const [permission, requestPermission] = useCameraPermissions()
  // Asks once per opening; a refusal shows the reason with "try again" / "type the code" (ui-ppc#134).
  const askedRef = useRef(false)

  useEffect(() => {
    if (!visible || !permission || permission.granted) return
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
  }, [onTrouble, permission, requestPermission, visible])

  if (!permission?.granted) return null

  return (
    <CameraView
      active={visible}
      barcodeScannerSettings={NATIVE_BARCODE_SETTINGS}
      facing={facing}
      onBarcodeScanned={result => onCode(result?.data)}
      onMountError={() => onTrouble('cameraUnavailable')}
      style={{ flex: 1 }}
    />
  )
}

/** Full screen camera. Reads one code, hands it to `onScan` (same path as the USB scanner) and closes. */
const CameraScanModal = ({ visible, onClose, onScan, facing: initialFacing = 'back' }) => {
  const { ppcColors } = useDisplayTheme()
  const styles = useMemo(() => createStyles(ppcColors), [ppcColors])
  const insetPadding = useModalInsetPadding()
  const [error, setError] = useState(null)
  const [facing, setFacing] = useState(initialFacing)
  const [webReady, setWebReady] = useState(false)
  const lockedRef = useRef(false)
  const mode = resolveCameraMode()

  useEffect(() => (visible ? holdCamera() : undefined), [visible])

  useEffect(() => {
    if (visible) {
      lockedRef.current = false
      setError(null)
      setFacing(initialFacing)
    }
  }, [visible, initialFacing])

  // A new stream starts on open and on every camera flip: back to "preparing" until it reads (ui-ppc#74).
  useEffect(() => {
    setWebReady(false)
  }, [visible, facing])

  const handleWebReady = useCallback(() => setWebReady(true), [])

  const handleCode = useCallback(rawCode => {
    const code = String(rawCode || '').trim()
    if (!code || lockedRef.current) return
    lockedRef.current = true
    // An error of the scan handler must not escape into the native camera event (ui-ppc#134).
    deliverScanSafely(onClose)
    deliverScanSafely(onScan, code)
  }, [onClose, onScan])

  const [attempt, setAttempt] = useState(0)
  const retry = useCallback(() => {
    lockedRef.current = false
    setError(null)
    setAttempt(current => current + 1)
  }, [])
  const handleTrouble = useCallback(reason => setError(reason || 'cameraFailed'), [])

  const handleError = useCallback(cameraError => {
    setError(cameraError?.name === 'NotAllowedError' ? 'cameraPermissionNeeded' : 'cameraUnavailable')
  }, [])

  const renderReader = () => {
    if (error) {
      return <CameraTrouble onRetry={retry} onTypeCode={handleCode} ppcColors={ppcColors} reason={error} />
    }
    if (mode === 'web-detector') {
      // The <video> stays mounted under the overlay: it needs its element to receive the stream.
      return (
        <View style={styles.webReader}>
          <WebBarcodeCamera
            key={facing}
            active={visible}
            facing={facing}
            onCode={handleCode}
            onError={handleError}
            onReady={handleWebReady}
          />
          {webCameraFrameState({ error, ready: webReady }) === 'preparing' ? (
            <View style={styles.preparing}>
              <ActivityIndicator color={ppcColors.accent} />
              <Text style={styles.message}>{scannerText('message', 'preparingCamera')}</Text>
            </View>
          ) : null}
        </View>
      )
    }
    if (mode === 'native' || mode === 'web-qr') {
      return (
        <CameraErrorBoundary onError={() => setError('cameraFailed')} renderFallback={() => null} resetKey={`${facing}-${attempt}`}>
          <ExpoCameraReader key={`${facing}-${attempt}`} facing={facing} visible={visible} onCode={handleCode} onTrouble={handleTrouble} />
        </CameraErrorBoundary>
      )
    }
    return <CameraTrouble onTypeCode={handleCode} ppcColors={ppcColors} reason="cameraUnavailable" />
  }

  return (
    <Modal animationType="slide" onRequestClose={onClose} visible={visible}>
      <View style={[styles.container, insetPadding]}>
        <Text style={styles.title}>{scannerText('title', 'scanWithCamera')}</Text>
        <Text style={styles.hint}>{scannerText('message', 'pointCamera')}</Text>
        <View style={styles.frame}>{visible ? renderReader() : null}</View>
        {mode === 'web-qr' ? <Text style={styles.hint}>{scannerText('message', 'onlyQrOnThisBrowser')}</Text> : null}
        <Pressable
          accessibilityLabel={scannerText('button', 'flipCamera')}
          accessibilityRole="button"
          onPress={() => {
            setError(null)
            setFacing(current => otherCameraFacing(current))
          }}
          style={styles.flipButton}
        >
          <Text style={styles.flipText}>{scannerText('button', 'flipCamera')}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={onClose} style={styles.closeButton}>
          <Text style={styles.closeText}>{scannerText('button', 'close')}</Text>
        </Pressable>
      </View>
    </Modal>
  )
}

const createStyles = ppcColors =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: ppcColors.appBg, padding: 16, gap: 12 },
    title: { color: ppcColors.textPrimary, fontSize: 18, fontWeight: '700', textAlign: 'center' },
    hint: { color: ppcColors.textSecondary, fontSize: 13, textAlign: 'center' },
    frame: {
      flex: 1,
      borderRadius: 12,
      overflow: 'hidden',
      backgroundColor: ppcColors.cardBg,
      justifyContent: 'center',
    },
    message: { color: ppcColors.textPrimary, fontSize: 15, textAlign: 'center', padding: 16 },
    webReader: { flex: 1 },
    // Opaque cover over the video until the decoder is ready, same card colour as the frame.
    preparing: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: ppcColors.cardBg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    flipButton: {
      minHeight: 48,
      borderRadius: 10,
      backgroundColor: ppcColors.cardBg,
      borderWidth: 1,
      borderColor: ppcColors.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },
    closeButton: {
      minHeight: 48,
      borderRadius: 10,
      backgroundColor: ppcColors.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },
    closeText: { color: ppcColors.onAccent, fontSize: 16, fontWeight: '700' },
    // Outlined button on cardBg: onAccent equals cardBg, so the label uses accent like the border (ui-ppc#74).
    flipText: { color: ppcColors.accent, fontSize: 16, fontWeight: '700' },
  })

export default CameraScanModal
