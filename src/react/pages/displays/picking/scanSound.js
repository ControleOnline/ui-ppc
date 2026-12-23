// Beep on every scan of the picking display (ui-ppc#94): "um bip quando qualquer coisa for bipada".
// Pure rules + the generated beeps (WAV in a data URI, so no new asset or native module is needed).
// The player lives in scanSoundPlayer.js (expo-audio, already in the app).

// Same toggle as the order alert sound (ui-common DEVICE_ALERT_SOUND_ENABLED_KEY).
export const SCAN_SOUND_ENABLED_KEY = 'notification-sound-enabled'

export const SCAN_SOUND_SUCCESS = 'success'
export const SCAN_SOUND_ERROR = 'error'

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

export const isScanSoundEnabled = deviceConfig => {
  const value = parseConfigs(deviceConfig?.configs)[SCAN_SOUND_ENABLED_KEY]
  return value === true || value === 1 || ['1', 'true', 'yes', 'on'].includes(String(value ?? '').trim().toLowerCase())
}

/** Outcomes: 'found' (product, choices, label, packing item), 'notFound' (unknown code), 'error' (request failed). */
export const decideScanSound = ({ enabled, outcome }) => {
  if (!enabled) return null
  if (outcome === 'found') return SCAN_SOUND_SUCCESS
  if (outcome === 'notFound' || outcome === 'error') return SCAN_SOUND_ERROR
  return null
}

const SAMPLE_RATE = 16000
// [frequency Hz (0 = silence), milliseconds]
const BEEPS = {
  [SCAN_SOUND_SUCCESS]: [[1500, 110]],
  [SCAN_SOUND_ERROR]: [[330, 170], [0, 60], [330, 260]],
}

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
const toBase64 = bytes => {
  let out = ''
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i]
    const b = i + 1 < bytes.length ? bytes[i + 1] : 0
    const c = i + 2 < bytes.length ? bytes[i + 2] : 0
    const triple = (a << 16) | (b << 8) | c
    out += ALPHABET[(triple >> 18) & 63] + ALPHABET[(triple >> 12) & 63]
    out += i + 1 < bytes.length ? ALPHABET[(triple >> 6) & 63] : '='
    out += i + 2 < bytes.length ? ALPHABET[triple & 63] : '='
  }
  return out
}

/** 16-bit mono PCM WAV of the beep of `kind`. */
export const buildBeepWav = kind => {
  const parts = BEEPS[kind] || BEEPS[SCAN_SOUND_SUCCESS]
  const samples = []
  parts.forEach(([frequency, ms]) => {
    const count = Math.round((SAMPLE_RATE * ms) / 1000)
    for (let i = 0; i < count; i += 1) {
      // 6 ms fade in/out avoids clicks.
      const edge = Math.min(1, i / (SAMPLE_RATE * 0.006), (count - i) / (SAMPLE_RATE * 0.006))
      samples.push(frequency ? Math.round(Math.sin((2 * Math.PI * frequency * i) / SAMPLE_RATE) * 0.8 * 32767 * edge) : 0)
    }
  })
  const dataSize = samples.length * 2
  const bytes = new Uint8Array(44 + dataSize)
  const view = new DataView(bytes.buffer)
  const text = (offset, value) => [...value].forEach((char, i) => view.setUint8(offset + i, char.charCodeAt(0)))
  text(0, 'RIFF'); view.setUint32(4, 36 + dataSize, true); text(8, 'WAVE')
  text(12, 'fmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true)
  view.setUint32(24, SAMPLE_RATE, true); view.setUint32(28, SAMPLE_RATE * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true)
  text(36, 'data'); view.setUint32(40, dataSize, true)
  samples.forEach((sample, i) => view.setInt16(44 + i * 2, sample, true))
  return bytes
}

export const buildBeepDataUri = kind => `data:audio/wav;base64,${toBase64(buildBeepWav(kind))}`
