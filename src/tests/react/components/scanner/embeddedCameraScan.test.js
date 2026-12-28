const { describe, expect, it } = global

const {
  otherCameraFacing,
  cameraFacingForDeviceConfig,
  cameraFacingForMode,
  createScanDebouncer,
  EMBEDDED_BARCODE_TYPES,
  resolveDisplayCameraScan,
} = require('../../../../react/components/scanner/embeddedCameraScan')

describe('resolveDisplayCameraScan (ui-ppc#77)', () => {
  it('stays off while the device config has not loaded', () => {
    expect(resolveDisplayCameraScan(null)).toBe('off')
    expect(resolveDisplayCameraScan(undefined)).toBe('off')
  })

  it('is on (front) by default when the key is missing or unknown (ui-ppc#158)', () => {
    expect(resolveDisplayCameraScan({ type: 'DISPLAY', configs: '{}' })).toBe('front')
    expect(resolveDisplayCameraScan({ type: 'DISPLAY' })).toBe('front')
    expect(resolveDisplayCameraScan({ type: 'DISPLAY', configs: '{"display-camera-scan":"banana"}' })).toBe('front')
    expect(resolveDisplayCameraScan({ type: 'DISPLAY', configs: 'not json' })).toBe('front')
    expect(resolveDisplayCameraScan({ type: 'DISPLAY', configs: '{"display-camera-scan":""}' })).toBe('front')
  })

  it('is off only when saved off', () => {
    for (const value of ['off', 'OFF', '0', 'false', 'no', 'none']) {
      expect(resolveDisplayCameraScan({ configs: { 'display-camera-scan': value } })).toBe('off')
    }
  })

  it('reads front and back from JSON string or object configs', () => {
    expect(resolveDisplayCameraScan({ configs: '{"display-camera-scan":"front"}' })).toBe('front')
    expect(resolveDisplayCameraScan({ configs: { 'display-camera-scan': ' BACK ' } })).toBe('back')
    expect(resolveDisplayCameraScan({ configs: { 'display-camera-scan': 'off' } })).toBe('off')
  })
})

describe('cameraFacingForMode', () => {
  it('maps the mode to the expo-camera facing', () => {
    expect(cameraFacingForMode('front')).toBe('front')
    expect(cameraFacingForMode('back')).toBe('back')
    expect(cameraFacingForMode('off')).toBeNull()
    expect(cameraFacingForMode(undefined)).toBeNull()
  })
})

describe('createScanDebouncer', () => {
  it('ignores the same code inside the window and accepts it again after', () => {
    const debouncer = createScanDebouncer(2000)
    expect(debouncer.accept('789', 1000)).toBe(true)
    expect(debouncer.accept('789', 2500)).toBe(false)
    expect(debouncer.accept('789', 2999)).toBe(false)
    expect(debouncer.accept('789', 3000)).toBe(true)
  })

  it('accepts a different code at once and ignores empty codes', () => {
    const debouncer = createScanDebouncer(2000)
    expect(debouncer.accept('A', 0)).toBe(true)
    expect(debouncer.accept('B', 10)).toBe(true)
    expect(debouncer.accept('  ', 20)).toBe(false)
    expect(debouncer.accept(null, 20)).toBe(false)
  })
})

describe('barcode types', () => {
  it('lists the common formats', () => {
    expect(EMBEDDED_BARCODE_TYPES).toEqual(['ean13', 'ean8', 'code128', 'code39', 'qr', 'upc_a', 'upc_e', 'itf14', 'datamatrix'])
  })
})

describe('cameraFacingForDeviceConfig (ui-ppc#80)', () => {
  it('uses the camera configured on the display, on any display type', () => {
    expect(cameraFacingForDeviceConfig({ configs: '{"display-camera-scan":"front"}' })).toBe('front')
    expect(cameraFacingForDeviceConfig({ configs: { 'display-camera-scan': 'back' } })).toBe('back')
  })

  it('falls back to the back camera when the scan is off or not configured', () => {
    expect(cameraFacingForDeviceConfig(null)).toBe('back')
    expect(cameraFacingForDeviceConfig({ configs: '{"display-camera-scan":"off"}' })).toBe('back')
  })

  it('uses the front camera when the key is missing (on by default, ui-ppc#158)', () => {
    expect(cameraFacingForDeviceConfig({ type: 'DISPLAY', configs: '{}' })).toBe('front')
  })
})

describe('otherCameraFacing (ui-ppc#80)', () => {
  it('flips front and back', () => {
    expect(otherCameraFacing('front')).toBe('back')
    expect(otherCameraFacing('back')).toBe('front')
    expect(otherCameraFacing(undefined)).toBe('front')
  })

  it('keeps the camera off by default on devices that are not the display (phone/manager)', () => {
    expect(resolveDisplayCameraScan({ type: 'MANAGER', configs: '{}' })).toBe('off')
    expect(resolveDisplayCameraScan({ type: 'PDV' })).toBe('off')
    expect(resolveDisplayCameraScan({ type: 'MANAGER', configs: { 'display-camera-scan': 'front' } })).toBe('front')
  })
})
