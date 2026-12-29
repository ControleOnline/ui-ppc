// Only one camera preview at a time: while the full screen camera is open the always-on one is released.
// Pure (no react-native import), so it runs in the module's jest suite.
let holders = 0
const listeners = new Set()
const notify = () => listeners.forEach(listener => listener(holders > 0))

export const isCameraHeld = () => holders > 0

/** Takes the camera; returns the release function (safe to call twice). */
export const holdCamera = () => {
  holders += 1
  notify()
  let released = false
  return () => {
    if (released) return
    released = true
    holders -= 1
    notify()
  }
}

export const subscribeCameraHeld = listener => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
