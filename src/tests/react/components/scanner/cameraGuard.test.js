const { describe, expect, it } = global

const {
  CAMERA_GUARD_STABLE,
  CAMERA_GUARD_STARTING,
  buildGuardRecord,
  createCameraGuard,
  deliverScanSafely,
  parseGuardRecord,
  wasCameraInterrupted,
} = require('../../../../react/components/scanner/cameraGuard')

const memoryStorage = () => {
  const data = new Map()
  return {
    data,
    getItem: async key => (data.has(key) ? data.get(key) : null),
    setItem: async (key, value) => void data.set(key, value),
    removeItem: async key => void data.delete(key),
  }
}

describe('camera crash guard (ui-ppc#134)', () => {
  it('reads only well formed records', () => {
    expect(parseGuardRecord(null)).toBeNull()
    expect(parseGuardRecord('not json')).toBeNull()
    expect(parseGuardRecord('{"state":"other"}')).toBeNull()
    expect(parseGuardRecord(buildGuardRecord(CAMERA_GUARD_STARTING, 'front', 10))).toEqual({ state: 'starting', at: 10, facing: 'front' })
  })

  it('flags a start that never became stable', () => {
    expect(wasCameraInterrupted(buildGuardRecord(CAMERA_GUARD_STARTING, 'back'))).toBe(true)
    expect(wasCameraInterrupted(buildGuardRecord(CAMERA_GUARD_STABLE, 'back'))).toBe(false)
    expect(wasCameraInterrupted(null)).toBe(false)
  })

  it('app closed while opening the camera: next start finds it interrupted; stable or retry clears it', async () => {
    const storage = memoryStorage()
    const guard = createCameraGuard(storage)
    expect(await guard.interrupted()).toBe(false)
    await guard.starting('front')
    // The process dies here (native crash): a new guard over the same storage is the next app start.
    expect(await createCameraGuard(storage).interrupted()).toBe(true)
    await guard.stable('front')
    expect(await guard.interrupted()).toBe(false)
    await guard.starting('front')
    await guard.clear()
    expect(await guard.interrupted()).toBe(false)
  })

  it('never blocks the camera when the storage is missing or fails', async () => {
    expect(await createCameraGuard(null).interrupted()).toBe(false)
    const broken = { getItem: async () => { throw new Error('x') }, setItem: () => { throw new Error('y') }, removeItem: async () => { throw new Error('z') } }
    const guard = createCameraGuard(broken)
    expect(await guard.interrupted()).toBe(false)
    await expect(guard.starting('back')).resolves.toBeNull()
    await expect(guard.clear()).resolves.toBeNull()
  })

  it('a scan handler error never escapes (sync throw or rejected promise)', async () => {
    const errors = []
    expect(deliverScanSafely(() => { throw new Error('boom') }, '123', e => errors.push(e.message))).toBe(false)
    expect(deliverScanSafely(() => Promise.reject(new Error('later')), '123', e => errors.push(e.message))).toBe(true)
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(errors).toEqual(['boom', 'later'])
    const seen = []
    expect(deliverScanSafely(code => seen.push(code), '789')).toBe(true)
    expect(seen).toEqual(['789'])
    expect(deliverScanSafely(undefined, '1')).toBe(true)
  })
})
