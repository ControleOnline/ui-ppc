import { resolveDefaultStorage } from '../scanner/cameraGuard'

// Position and "hidden" of the floating button live on the device (app-community#2141).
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

/** Shows the floating button again after the user hid it (menu "Assistente" of the app). */
export const showProductAssistantAgain = () => writeAssistantValue(HIDDEN_KEY, null)
