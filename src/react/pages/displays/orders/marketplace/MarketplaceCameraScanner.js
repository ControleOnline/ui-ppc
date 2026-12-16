import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Modal, Platform, Pressable, Text, View } from 'react-native'

import { useMarketplaceStyles } from './marketplaceShipments.styles'

// Camera reading of the Flex QR and the agency barcode in the app (ui-ppc#31), same flow as the USB
// scanner (/shipments/scan). Same camera as ui-orders/LinkedOrderCameraScanner (expo-camera).
let expoCamera = null
try {
  expoCamera = require('expo-camera')
} catch {
  expoCamera = null
}

const t = (type, key) => global.t?.t('display', type, key)
const BARCODE_TYPES = ['qr', 'code128', 'code39', 'ean13', 'ean8', 'itf14', 'pdf417', 'datamatrix']

export const canUseCameraScanner = () => Platform.OS !== 'web' && Boolean(expoCamera?.CameraView)

const CameraScannerModal = ({ visible, onClose, onScan, styles }) => {
  const { CameraView, useCameraPermissions } = expoCamera
  const [permission, requestPermission] = useCameraPermissions()
  const lockedRef = useRef(false)

  useEffect(() => {
    if (!visible) {
      lockedRef.current = false
      return
    }
    if (!permission?.granted && permission?.canAskAgain !== false) void requestPermission()
  }, [permission?.canAskAgain, permission?.granted, requestPermission, visible])

  const handleScanned = useCallback(result => {
    const code = String(result?.data || '').trim()
    if (!code || lockedRef.current) return
    lockedRef.current = true
    onScan(code)
    onClose()
  }, [onClose, onScan])

  return (
    <Modal animationType="slide" onRequestClose={onClose} visible={visible}>
      <View style={styles.cameraContainer}>
        <Text style={styles.cameraTitle}>{t('title', 'scanLabelWithCamera')}</Text>
        <View style={styles.cameraFrame}>
          {permission?.granted ? (
            <CameraView
              active={visible}
              barcodeScannerSettings={{ barcodeTypes: BARCODE_TYPES }}
              facing="back"
              onBarcodeScanned={handleScanned}
              style={{ flex: 1 }}
            />
          ) : (
            <Text style={styles.cameraMessage}>{t('message', 'cameraPermissionNeeded')}</Text>
          )}
        </View>
        <Pressable accessibilityRole="button" onPress={onClose} style={styles.cameraCloseButton}>
          <Text style={styles.cameraCloseText}>{t('button', 'close')}</Text>
        </Pressable>
      </View>
    </Modal>
  )
}

/** "Ler com a câmera" button, shown only in the app next to "Imprimir etiquetas". */
export const MarketplaceCameraScanButton = ({ shipments }) => {
  const { styles } = useMarketplaceStyles()
  const [open, setOpen] = useState(false)
  if (!shipments.canScan || !canUseCameraScanner()) return null

  return (
    <>
      <Pressable accessibilityRole="button" onPress={() => setOpen(true)} style={styles.printButton}>
        <Text style={styles.printButtonText}>{t('button', 'scanWithCamera')}</Text>
      </Pressable>
      {open ? (
        <CameraScannerModal
          visible={open}
          onClose={() => setOpen(false)}
          onScan={shipments.scanCode}
          styles={styles}
        />
      ) : null}
    </>
  )
}
