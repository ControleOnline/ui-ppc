import {
  WEB_BARCODE_FORMATS,
  browserHasBarcodeDetector,
  browserHasCameraApi,
  hasVideoInput,
  pickSupportedFormats,
} from '../../../../react/components/scanner/cameraSupport'
import { scannerText } from '../../../../react/components/scanner/scannerTexts'

describe('cameraSupport (app-community#2057)', () => {
  it('keeps QR and Code 128 when the browser lists them', () => {
    expect(pickSupportedFormats(['code_128', 'qr_code', 'aztec'])).toEqual(['qr_code', 'code_128'])
  })

  it('asks for every format when the browser cannot tell which it reads', () => {
    expect(pickSupportedFormats(undefined)).toEqual(WEB_BARCODE_FORMATS)
    expect(pickSupportedFormats([])).toEqual(WEB_BARCODE_FORMATS)
    expect(pickSupportedFormats(['aztec'])).toEqual(WEB_BARCODE_FORMATS)
  })

  it('needs getUserMedia to open a camera', () => {
    expect(browserHasCameraApi({ mediaDevices: { getUserMedia: () => null } })).toBe(true)
    expect(browserHasCameraApi({})).toBe(false)
    expect(browserHasCameraApi(undefined)).toBe(false)
  })

  it('detects the browser BarcodeDetector', () => {
    expect(browserHasBarcodeDetector({ BarcodeDetector: function BarcodeDetector() {} })).toBe(true)
    expect(browserHasBarcodeDetector({})).toBe(false)
  })

  it('hides the camera on a device without a video input', async () => {
    const nav = devices => ({
      mediaDevices: { getUserMedia: () => null, enumerateDevices: async () => devices },
    })
    await expect(hasVideoInput(nav([{ kind: 'audioinput' }]))).resolves.toBe(false)
    await expect(hasVideoInput(nav([{ kind: 'videoinput', label: '' }]))).resolves.toBe(true)
    await expect(hasVideoInput(nav([]))).resolves.toBe(true)
    await expect(hasVideoInput({})).resolves.toBe(false)
  })

  it('shows the Portuguese text while the key is not translated', () => {
    const previous = global.t
    global.t = { t: (_store, _type, key) => key }
    expect(scannerText('title', 'scanWithCamera')).toBe('Ler com a câmera')
    global.t = { t: () => 'Scan with camera' }
    expect(scannerText('title', 'scanWithCamera')).toBe('Scan with camera')
    global.t = previous
  })
})
