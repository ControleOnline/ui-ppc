// Always-on camera of the conference display (ui-ppc#77). Pure rules, no react-native import, so
// they run in the module's jest suite.
export const DISPLAY_CAMERA_SCAN_CONFIG_KEY = 'display-camera-scan'

// Same repeated-code window as a person holding the label in front of the camera for a moment.
export const EMBEDDED_SCAN_DEBOUNCE_MS = 2000

// expo-camera barcode types read by the embedded camera.
export const EMBEDDED_BARCODE_TYPES = ['ean13', 'ean8', 'code128', 'code39', 'qr', 'upc_a', 'upc_e', 'itf14', 'datamatrix']

const parseConfigs = configs => {
  if (!configs) return {}
  if (typeof configs === 'object') return configs
  try {
    const parsed = JSON.parse(String(configs))
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

/** 'off' | 'front' | 'back' from the device_config of the display (anything else is off). */
export const resolveDisplayCameraScan = deviceConfig => {
  const value = String(parseConfigs(deviceConfig?.configs)?.[DISPLAY_CAMERA_SCAN_CONFIG_KEY] ?? '').trim().toLowerCase()
  return value === 'front' || value === 'back' ? value : 'off'
}

/** expo-camera `facing` for the mode, or null when the camera stays off. */
export const cameraFacingForMode = mode => (mode === 'front' || mode === 'back' ? mode : null)

/** Camera of the top button: the display's configured one, back when the scan is off. */
export const cameraFacingForDeviceConfig = deviceConfig =>
  cameraFacingForMode(resolveDisplayCameraScan(deviceConfig)) || 'back'

/** The other camera: the flip button of the camera modal switches front <-> back. */
export const otherCameraFacing = facing => (facing === 'front' ? 'back' : 'front')

/**
 * Debounce of the same code: `accept(code, now)` is true when the code was not accepted in the last
 * `windowMs`. Another code, or the same one after the window, is accepted again.
 */
export const createScanDebouncer = (windowMs = EMBEDDED_SCAN_DEBOUNCE_MS) => {
  const lastSeen = new Map()
  return {
    accept(rawCode, now = Date.now()) {
      const code = String(rawCode ?? '').trim()
      if (!code) return false
      const last = lastSeen.get(code)
      if (last !== undefined && now - last < windowMs) return false
      lastSeen.clear()
      lastSeen.set(code, now)
      return true
    },
  }
}
