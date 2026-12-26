// Camera crash guard (ui-ppc#134). A native camera failure can close the whole app before JavaScript sees
// any error, and the always-on display camera then opened again on every start: the display was unusable.
// Before the camera starts we write "starting"; once it has run for a few seconds we write "stable". If the
// app starts and still finds "starting", the last start died with the camera opening: the camera stays off
// with a notice and a "try again" button, and the display keeps working with the scanner and typed codes.
// Pure rules here (no react-native import) so they run in the module's jest suite; storage is injected.

export const CAMERA_GUARD_STORAGE_KEY = '@controleonline/ui-ppc/camera-guard'

// Time the camera must stay open without the app closing before the start counts as safe.
export const CAMERA_STABLE_AFTER_MS = 4000

export const CAMERA_GUARD_STARTING = 'starting'
export const CAMERA_GUARD_STABLE = 'stable'

/** Parses what the storage returned; anything unexpected is "no record". */
export const parseGuardRecord = raw => {
  if (!raw) return null
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
    if (!parsed || typeof parsed !== 'object') return null
    if (parsed.state !== CAMERA_GUARD_STARTING && parsed.state !== CAMERA_GUARD_STABLE) return null
    return { state: parsed.state, at: Number(parsed.at) || 0, facing: parsed.facing || null }
  } catch {
    return null
  }
}

/** True when the previous camera start never became stable: the app closed while opening the camera. */
export const wasCameraInterrupted = record => parseGuardRecord(record)?.state === CAMERA_GUARD_STARTING

export const buildGuardRecord = (state, facing, now = Date.now()) => JSON.stringify({ state, facing: facing || null, at: now })

/**
 * Guard over an AsyncStorage-like object ({getItem, setItem, removeItem}). Every call swallows storage
 * errors: without storage the camera simply works as before, it never blocks the display.
 */
export const createCameraGuard = (storage, key = CAMERA_GUARD_STORAGE_KEY) => {
  const safe = async (fn, fallback = null) => {
    if (!storage) return fallback
    try {
      return await fn()
    } catch {
      return fallback
    }
  }
  return {
    interrupted: () => safe(async () => wasCameraInterrupted(await storage.getItem(key)), false),
    starting: facing => safe(() => storage.setItem(key, buildGuardRecord(CAMERA_GUARD_STARTING, facing))),
    stable: facing => safe(() => storage.setItem(key, buildGuardRecord(CAMERA_GUARD_STABLE, facing))),
    clear: () => safe(() => storage.removeItem(key)),
  }
}

let defaultStorage
/** AsyncStorage of the app when it is installed (app-community has it); null otherwise. */
export const resolveDefaultStorage = () => {
  if (defaultStorage !== undefined) return defaultStorage
  try {
    const mod = require('@react-native-async-storage/async-storage')
    defaultStorage = mod?.default || mod || null
  } catch {
    defaultStorage = null
  }
  return defaultStorage
}

/** Calls a scan handler without letting its error escape into a native camera event (that closes the app). */
export const deliverScanSafely = (handler, code, onError) => {
  try {
    const result = handler?.(code)
    if (result && typeof result.catch === 'function') result.catch(error => onError?.(error))
    return true
  } catch (error) {
    onError?.(error)
    return false
  }
}
