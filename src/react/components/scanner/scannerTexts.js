// Texts of the camera scanner and the small header buttons (translation store "display"). Until a key is
// translated the pt-BR text below is shown instead of the raw key (same rule as conferenceTexts).
const DEFAULTS = {
  title: {
    scanWithCamera: 'Ler com a câmera',
    printLabels: 'Imprimir etiquetas',
  },
  message: {
    preparingCamera: 'Preparando a câmera...',
    pointCamera: 'Aponte para o QR code ou o código de barras do produto ou da etiqueta',
    cameraPermissionNeeded: 'Permita o uso da câmera para ler os códigos',
    cameraUnavailable: 'Não foi possível abrir a câmera neste aparelho',
    onlyQrOnThisBrowser: 'Neste navegador a câmera lê só QR code. Para código de barras, use o app ou o Chrome.',
  },
  button: {
    close: 'Fechar',
    flipCamera: 'Trocar câmera (frontal/traseira)',
  },
}

export const scannerText = (type, key) => {
  const fallback = DEFAULTS[type]?.[key] || key
  const translator = global.t
  const value = translator?.t?.('display', type, key)
  if (!value) return fallback
  const untranslated = typeof translator?.formatMessage === 'function' ? translator.formatMessage(key) : null
  return value === untranslated || value === key ? fallback : value
}

export const SCANNER_TEXT_DEFAULTS = DEFAULTS
