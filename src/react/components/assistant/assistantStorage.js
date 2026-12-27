import { resolveDefaultStorage } from '../scanner/cameraGuard'

// Position of the floating button lives on the device (app-community#2141); "hidden" only until the app reopens.
export const POSITION_KEY = 'co:product-assistant:offset'
export const HIDDEN_KEY = 'co:product-assistant:hidden'

const storage = () => {
  const native = resolveDefaultStorage()
  if (native?.getItem) return native
  const local = globalThis?.localStorage
  return local ? { getItem: async key => local.getItem(key), setItem: async (key, value) => local.setItem(key, value), removeItem: async key => local.removeItem(key) } : null
}

export const readAssistantValue = async key => {
  try {
    return (await storage()?.getItem(key)) ?? null
  } catch {
    return null
  }
}

export const writeAssistantValue = async (key, value) => {
  try {
    if (value === null || value === undefined) await storage()?.removeItem(key)
    else await storage()?.setItem(key, String(value))
  } catch {
    // Best effort: the button keeps working without storage.
  }
}

/** Clears a "hidden" saved by 1.0.113; hiding is per app session since 1.0.114. */
export const showProductAssistantAgain = () => writeAssistantValue(HIDDEN_KEY, null)
