// Pure rules of the "Etiquetas de envio do dia" modal (ui-ppc#146). No React Native imports, jest runs them.
//
// Two separate locks (Kim, 27/12): the company option "Operador pode trocar de impressora"
// (label-print-allow-printer-change) only decides whether the operator picks ANOTHER printer. It never
// blocks printing again labels already printed: "O que imprimir" (and "Todas" to reprint) always shows.

export const LABEL_SELECTION_UNPRINTED = 'unprinted'
export const LABEL_SELECTION_ALL = 'all'

/**
 * `{empty, reprintOnly, selection, count, selectionKeys, canChoosePrinter}`:
 * - empty: no shipment today at all — only the notice and "Entendi";
 * - reprintOnly: shipments today but every label already printed — the notice plus "Todas (reimprimir)";
 * - selection/count: what the print button sends (reprintOnly forces "Todas").
 */
export const resolveLabelPanelState = ({ summary = {}, selection = LABEL_SELECTION_UNPRINTED, loading = false, printerChangeAllowed = false } = {}) => {
  const total = Math.max(0, Number(summary?.total) || 0)
  const unprinted = Math.max(0, Number(summary?.unprinted) || 0)
  const empty = total === 0 && unprinted === 0 && !loading
  const reprintOnly = !empty && unprinted === 0 && total > 0
  const effective = reprintOnly ? LABEL_SELECTION_ALL : (selection === LABEL_SELECTION_ALL ? LABEL_SELECTION_ALL : LABEL_SELECTION_UNPRINTED)
  return {
    empty,
    reprintOnly,
    selection: effective,
    count: effective === LABEL_SELECTION_ALL ? total : unprinted,
    selectionKeys: reprintOnly ? [LABEL_SELECTION_ALL] : [LABEL_SELECTION_UNPRINTED, LABEL_SELECTION_ALL],
    canChoosePrinter: Boolean(printerChangeAllowed),
  }
}
