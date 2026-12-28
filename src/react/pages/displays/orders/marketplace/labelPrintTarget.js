// Pure rules of where a Mercado Livre label is printed (ui-ppc#91). No React Native imports, so jest runs them.
//
// Web: the browser rasterizes (pdf.js) and prints the PDF, or sends ESC/POS jobs of its own.
// Native app: pdf.js does not run, so the API rasterizes the labels and queues them in the spool of the
// fixed printer of this device (device config `printer`); the tablet that manages it prints and cuts each one.

export const LABEL_PRINT_MODE_BROWSER = 'browser'
export const LABEL_PRINT_MODE_SERVER = 'server'

/**
 * `{mode, canPrint}`: `webPrint` = the browser can open the print dialog, `configuredPrinter` = the value
 * of the device config `printer` (empty when no printer is fixed).
 */
export const resolveLabelPrintCapability = ({ platform, webPrint = false, configuredPrinter = '' } = {}) => {
  if (platform === 'web') {
    return { mode: webPrint ? LABEL_PRINT_MODE_BROWSER : null, canPrint: Boolean(webPrint) }
  }
  const fixed = String(configuredPrinter || '').trim() !== ''
  return { mode: fixed ? LABEL_PRINT_MODE_SERVER : null, canPrint: fixed }
}

/**
 * Option that a stored value points to. The device config `printer` keeps the printer device id
 * (a Bluetooth address, for example) while an option value is its config IRI, so both are accepted (ui-ppc#144).
 */
export const findPrinterOption = ({ printerOptions = [], value = '', getValue = printer => printer?.device }) => {
  const wanted = String(value || '').trim()
  if (!wanted) return null
  const options = Array.isArray(printerOptions) ? printerOptions : []
  return (
    options.find(option => String(getValue(option) || '').trim() === wanted) ||
    options.find(option => String(option?.device || '').trim() === wanted) ||
    null
  )
}

/** Printer (`{device, ...}`) that receives the labels of the server mode: the chosen one, else the fixed one. */
export const pickServerPrinter = ({ printerOptions = [], selectedValue = '', configuredValue = '', getValue = printer => printer?.device }) => {
  for (const wanted of [selectedValue, configuredValue]) {
    const found = findPrinterOption({ printerOptions, value: wanted, getValue })
    if (found?.device) return found
  }
  return null
}

/**
 * Server-mode printer, also while the printer options are still loading (ui-ppc#166): the API only needs the
 * device id, and the device config `printer` already holds it (a Bluetooth address, for example). Before this,
 * a tap right after opening the app threw `printer_not_found` and showed "Confira a impressora".
 * A config IRI (`/device_configs/…`) is not a device id, so it still waits for the options.
 */
export const resolveServerPrinter = ({ printerOptions = [], selectedValue = '', configuredValue = '', getValue }) => {
  const found = pickServerPrinter({ printerOptions, selectedValue, configuredValue, getValue })
  if (found) return found
  const configured = String(configuredValue || '').trim()
  const loaded = Array.isArray(printerOptions) && printerOptions.length > 0
  return !loaded && configured && !configured.startsWith('/') ? { device: configured } : null
}

/** Same labels asked again (one line, or "all"): the key of the request queue below. */
export const labelRequestKey = orderIds => {
  const ids = Array.isArray(orderIds) ? orderIds.map(Number).filter(Boolean).sort((a, b) => a - b) : []
  return ids.length ? ids.join(',') : 'all'
}

/**
 * Label requests run one at a time (ui-ppc#166). The button is free at once since ui-ppc#162, so taps used to
 * send parallel POSTs: on the API each one syncs the same shipments and they waited on each other's row locks
 * (500, lock wait timeout) while every finished one queued the same label again. `run` returns null when the
 * same labels are already queued or printing, so no second request and no duplicate paper.
 */
// The API now answers in about a second (spool pending), so the key used to be free again before the modal had
// finished closing: a second tap of the same gesture sent a second request and a second "enviada para a fila".
// The key stays taken for a short while after the answer (ui-ppc#22).
export const LABEL_REPEAT_GUARD_MS = 4000

export const createLabelRequestQueue = ({ repeatGuardMs = 0 } = {}) => {
  let tail = Promise.resolve()
  const pending = new Set()
  // A failed request frees the key at once (the operator may try again); an answered one keeps it for a while.
  const release = (key, ok) => {
    if (ok && repeatGuardMs > 0) setTimeout(() => pending.delete(key), repeatGuardMs)
    else pending.delete(key)
  }
  return {
    run: (key, task) => {
      if (pending.has(key)) return null
      pending.add(key)
      const done = tail.then(() => task()).then(
        value => { release(key, true); return value },
        error => { release(key, false); throw error },
      )
      tail = done.catch(() => {})
      return done
    },
  }
}

/** Reads the API answer of the labels request: pages queued, labels marked as printed, failures. */
export const summarizeLabelPrint = response => {
  const printed = Array.isArray(response?.printed) ? response.printed.length : 0
  const failed = Array.isArray(response?.failed) ? response.failed.length : 0
  const pages = Number(response?.pages ?? (Array.isArray(response?.documents) ? response.documents.length : 0)) || 0
  // Nothing waiting to print is not an error (the "print all" button with every label already out).
  return { printed, failed, pages, ok: pages > 0, empty: pages === 0 && failed === 0 }
}

// The labels request waits for Mercado Livre and the rasterizing on the API. Without a limit a stuck
// request kept the print buttons grey for good (ui-ppc#162); after this delay the print fails with a message.
export const LABEL_REQUEST_TIMEOUT_MS = 60000
export const LABEL_TIMEOUT_ERROR = 'label_timeout'
// "Imprimir todas" builds every label of the day on the API; in background it may take longer.
export const LABEL_BACKGROUND_TIMEOUT_MS = 180000

export const withLabelTimeout = (promise, ms = LABEL_REQUEST_TIMEOUT_MS) => {
  let timer
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(LABEL_TIMEOUT_ERROR)), ms)
  })
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer))
}
