// Where the camera can read codes (app-community#2057). Pure helpers, no react-native import, so the
// rules run in the module's jest suite.

// BarcodeDetector formats, in the order a label or product usually carries them.
export const WEB_BARCODE_FORMATS = [
  'qr_code',
  'code_128',
  'ean_13',
  'ean_8',
  'code_39',
  'itf',
  'upc_a',
  'upc_e',
  'data_matrix',
  'pdf417',
]

/** Formats of the list that this browser's BarcodeDetector reads (all of them when it cannot tell). */
export const pickSupportedFormats = (supported, wanted = WEB_BARCODE_FORMATS) => {
  if (!Array.isArray(supported) || !supported.length) return wanted
  const filtered = wanted.filter(format => supported.includes(format))
  return filtered.length ? filtered : wanted
}

/** The browser can open a camera at all (secure page with getUserMedia). */
export const browserHasCameraApi = (nav = globalThis.navigator) =>
  Boolean(nav?.mediaDevices && typeof nav.mediaDevices.getUserMedia === 'function')

/** Native barcode reading in the browser (Chrome on Android, Edge, Opera): reads barcodes, not only QR. */
export const browserHasBarcodeDetector = (scope = globalThis) =>
  typeof scope?.BarcodeDetector === 'function'

/**
 * Whether the device lists a video input. Browsers that hide the list before the permission is given
 * return entries without a label but still with kind 'videoinput'; with no list at all we assume yes.
 */
export const hasVideoInput = async (nav = globalThis.navigator) => {
  if (!browserHasCameraApi(nav)) return false
  if (typeof nav.mediaDevices.enumerateDevices !== 'function') return true
  try {
    const devices = await nav.mediaDevices.enumerateDevices()
    if (!Array.isArray(devices) || !devices.length) return true
    return devices.some(device => device?.kind === 'videoinput')
  } catch {
    return true
  }
}
