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

// Device option "Um bip separa a quantidade toda" (ui-ppc#115). Off (default): scanning a product to pick
// opens the quantity box. On: one scan records everything still left of that product.
export const DISPLAY_PICKING_SCAN_PICKS_ALL_CONFIG_KEY = 'display-picking-scan-picks-all'

export const isDisplayPickingScanPicksAll = deviceConfig =>
  isTruthyConfig(parseConfigs(deviceConfig?.configs)?.[DISPLAY_PICKING_SCAN_PICKS_ALL_CONFIG_KEY])

// Legacy device option "Pode trocar de impressora?" (display-allow-printer-change, ui-common#289). Kept
// readable for compatibility, but the label modal no longer uses it: the rule is the company's (ui-ppc#114).
export const DISPLAY_ALLOW_PRINTER_CHANGE_CONFIG_KEY = 'display-allow-printer-change'

export const isDisplayPrinterChangeAllowed = deviceConfig =>
  isTruthyConfig(parseConfigs(deviceConfig?.configs)?.[DISPLAY_ALLOW_PRINTER_CHANGE_CONFIG_KEY])

// Company option "Operador pode trocar de impressora" (ui-ppc#114, Kim 24/12), set by an admin or manager in
// the Manager print settings. Off (default): the labels go straight to the printer of the device and the
// modal never asks where to print. Only a stored truthy value turns the printer choice on.
export const COMPANY_LABEL_PRINTER_CHANGE_CONFIG_KEY = 'label-print-allow-printer-change'

export const isCompanyPrinterChangeAllowed = companyConfigs =>
  isTruthyConfig(parseConfigs(companyConfigs)?.[COMPANY_LABEL_PRINTER_CHANGE_CONFIG_KEY])

// Display option "Permitir reconferir": on by default, only a stored falsy value hides the button. The API
// reads the same key (api-platform-integration, POST /marketplace/picking/recheck).
export const DISPLAY_PICKING_ALLOW_RECHECK_CONFIG_KEY = 'display-picking-allow-recheck'

export const isDisplayPickingRecheckAllowed = deviceConfig =>
  !isFalsyConfig(parseConfigs(deviceConfig?.configs)?.[DISPLAY_PICKING_ALLOW_RECHECK_CONFIG_KEY])
