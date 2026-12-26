const {
  SCAN_SOUND_ERROR,
  SCAN_SOUND_SUCCESS,
  buildBeepDataUri,
  buildBeepWav,
  decideScanSound,
  isScanSoundEnabled,
} = require('../../../../../react/pages/displays/picking/scanSound')
const { describe, expect, it } = global

describe('scan beep (ui-ppc#94)', () => {
  it('follows the notification-sound-enabled device option', () => {
    expect(isScanSoundEnabled({ configs: '{"notification-sound-enabled":"1"}' })).toBe(true)
    expect(isScanSoundEnabled({ configs: { 'notification-sound-enabled': true } })).toBe(true)
    expect(isScanSoundEnabled({ configs: '{"notification-sound-enabled":"0"}' })).toBe(false)
    expect(isScanSoundEnabled({ configs: '{}' })).toBe(false)
    expect(isScanSoundEnabled(null)).toBe(false)
    expect(isScanSoundEnabled({ configs: 'not json' })).toBe(false)
  })

  it('beeps for every outcome, with a different sound for not found / error', () => {
    expect(decideScanSound({ enabled: true, outcome: 'found' })).toBe(SCAN_SOUND_SUCCESS)
    expect(decideScanSound({ enabled: true, outcome: 'notFound' })).toBe(SCAN_SOUND_ERROR)
    expect(decideScanSound({ enabled: true, outcome: 'error' })).toBe(SCAN_SOUND_ERROR)
    expect(SCAN_SOUND_ERROR).not.toBe(SCAN_SOUND_SUCCESS)
  })

  it('is silent when the option is off or the outcome is unknown', () => {
    expect(decideScanSound({ enabled: false, outcome: 'found' })).toBe(null)
    expect(decideScanSound({ enabled: true, outcome: 'other' })).toBe(null)
  })

  it('generates valid WAV beeps, the error one longer', () => {
    const ok = buildBeepWav(SCAN_SOUND_SUCCESS)
    const bad = buildBeepWav(SCAN_SOUND_ERROR)
    const text = (bytes, from) => String.fromCharCode(...bytes.slice(from, from + 4))
    expect(text(ok, 0)).toBe('RIFF')
    expect(text(ok, 8)).toBe('WAVE')
    expect(text(ok, 36)).toBe('data')
    expect(new DataView(ok.buffer).getUint32(40, true)).toBe(ok.length - 44)
    expect(bad.length).toBeGreaterThan(ok.length)
    expect(buildBeepDataUri(SCAN_SOUND_SUCCESS).startsWith('data:audio/wav;base64,UklGR')).toBe(true)
  })
})
