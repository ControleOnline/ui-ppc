// Device option "Mostrar opções de impressão de etiquetas" (ui-ppc#39). Off by default (Kim, 24/12 on ui-ppc#109:
// "pode deixar assim, é só arrumar no banco"): only a stored truthy value turns it on, on any display type.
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

// Device option "Conferir item por item ao embalar" (ui-ppc#85). Off (default): scanning the label shows the
// package and "Fechar pacote" closes it. On: the package closes only after every item was scanned.
export const DISPLAY_PACKING_ITEM_SCAN_CONFIG_KEY = 'display-packing-item-scan'

const isTruthyConfig = value =>
  ['1', 'true', 'yes', 'on'].includes(String(value ?? '').trim().toLowerCase()) || value === true || value === 1

export const isDisplayPackingItemScanEnabled = deviceConfig =>
  isTruthyConfig(parseConfigs(deviceConfig?.configs)?.[DISPLAY_PACKING_ITEM_SCAN_CONFIG_KEY])

const isFalsyConfig = value =>
  ['0', 'false', 'no', 'off'].includes(String(value ?? '').trim().toLowerCase()) || value === false || value === 0

export const isDisplayLabelPrintEnabled = deviceConfig =>
  isTruthyConfig(parseConfigs(deviceConfig?.configs)?.[DISPLAY_LABEL_PRINT_CONFIG_KEY])
