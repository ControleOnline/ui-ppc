// Device option "Mostrar opções de impressão de etiquetas" (ui-ppc#39). Off by default: the shipping
// conference display usually runs on a TV with only a scanner, and the labels are printed elsewhere.
export const DISPLAY_LABEL_PRINT_CONFIG_KEY = 'display-label-print-enabled'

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

export const isDisplayLabelPrintEnabled = deviceConfig => {
  const value = parseConfigs(deviceConfig?.configs)?.[DISPLAY_LABEL_PRINT_CONFIG_KEY]
  return ['1', 'true', 'yes', 'on'].includes(String(value ?? '').trim().toLowerCase()) || value === true || value === 1
}
