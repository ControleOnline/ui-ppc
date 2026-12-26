import React, { useCallback, useEffect, useState } from 'react'
import { Platform } from 'react-native'

import HeaderIconButton from '../HeaderIconButton'
import CameraScanModal, { resolveCameraMode } from './CameraScanModal'
import { hasVideoInput } from './cameraSupport'
import { scannerText } from './scannerTexts'

/**
 * Small camera button (app-community#2057): reads a QR code or barcode with the phone's camera and
 * hands it to `onScan`, the same handler the USB/keyboard scanner uses, so both keep working.
 * Hidden where the device has no camera that can read codes (e.g. a TV without a camera).
 */
const CameraScanButton = ({ onScan, enabled = true, facing = 'back' }) => {
  const [open, setOpen] = useState(false)
  const [available, setAvailable] = useState(() => Platform.OS !== 'web' && Boolean(resolveCameraMode()))

  useEffect(() => {
    if (Platform.OS !== 'web' || !resolveCameraMode()) return undefined
    let alive = true
    void hasVideoInput().then(result => {
      if (alive) setAvailable(result)
    })
    return () => {
      alive = false
    }
  }, [])

  const close = useCallback(() => setOpen(false), [])
  const handleScan = useCallback(code => onScan?.(code), [onScan])

  if (!enabled || !available || typeof onScan !== 'function') return null

  return (
    <>
      <HeaderIconButton
        active={open}
        icon="camera-outline"
        label={scannerText('title', 'scanWithCamera')}
        onPress={() => setOpen(true)}
      />
      {open ? <CameraScanModal visible={open} onClose={close} onScan={handleScan} facing={facing} /> : null}
    </>
  )
}

export default CameraScanButton
