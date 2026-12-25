// Pure helpers of the hidden scanner input (ui-ppc#100): keyboard-wedge scanners type the code and end it with Enter.
export const NATIVE_SCAN_MIN_LENGTH = 3
export const NATIVE_SCAN_IDLE_MS = 150

const LINE_END = /[\r\n]/

// Text typed into the hidden input -> { code, rest }: `code` is ready (a line end was typed), else null.
export const readScannerText = text => {
  const value = String(text ?? '')
  const index = value.search(LINE_END)
  if (index < 0) return { code: null, rest: value }
  return { code: finalizeScan(value.slice(0, index)), rest: value.slice(index + 1).replace(/^[\r\n]+/, '') }
}

// Final code of a burst, or '' when too short to be a scan.
export const finalizeScan = text => {
  const code = String(text ?? '').trim()
  return code.length >= NATIVE_SCAN_MIN_LENGTH ? code : ''
}

// The hidden input takes the focus back unless another (visible, editable) input holds it.
export const shouldRefocus = ({ focusedInput, ownInput }) => !focusedInput || focusedInput === ownInput
