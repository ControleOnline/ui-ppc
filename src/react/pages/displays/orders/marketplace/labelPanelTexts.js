// pt-BR defaults of the modal (ui-ppc#114): `global.t.t` answers the formatted key ("Print On",
// "Thermal80Hint") when a translation is missing, so a plain `|| fallback` never applied.
export const LABEL_PANEL_DEFAULTS = {
  title: { shippingLabelsToday: 'Etiquetas de envio do dia' },
  label: {
    pendingShipments: 'envios pendentes',
    withoutPrintedLabel: 'sem etiqueta impressa',
    whatToPrint: 'O que imprimir',
    unprintedLabels: 'Só as não impressas',
    allLabels: 'Todas',
    // ui-ppc#146: every label of today already printed — "Todas" prints them again.
    allLabelsReprint: 'Todas (reimprimir)',
    labelFormat: 'Formato',
    a4FourPerSheet: 'A4 (4 por folha)',
    thermalRoll: 'Térmica contínua',
    printOn: 'Imprimir em',
    browserPrint: 'Navegador (PDF)',
    printerOfDevice: 'Impressora deste aparelho',
    // Header counter of the conference (ui-ppc#72).
    shipmentsToPack: 'envios para embalar',
    shipmentToPack: 'envio para embalar',
    nothingToPack: 'Nada para embalar',
    updating: 'Atualizando…',
    // ui-ppc#162: jobs waiting in the spool of the device printer.
    printQueue: 'Fila de impressão',
    printQueueEmpty: 'Nada na fila de impressão.',
    printQueueWaiting: 'aguardando',
    // app-community#2349: just sent / label being built on the server / could not be built.
    printQueueSending: 'enviando',
    printQueuePending: 'gerando etiqueta',
    printQueueError: 'erro ao gerar',
  },
  message: {
    // The old top hint about A4/thermal layouts is gone (ui-ppc#114): the "Formato" group already says it.
    thermal80Hint: 'A etiqueta vai como imagem ESC/POS de 80 mm (576 pontos), sem margem em branco.',
    unableGenerateLabels: 'Não foi possível gerar as etiquetas. Tente de novo.',
    labelsSentToPrinter: 'etiquetas enviadas para a impressora.',
    labelsFailed: 'com falha.',
    noPendingLabels: 'Nenhuma etiqueta pendente',
    allLabelsPrintedToday: 'Todas as etiquetas de hoje já foram impressas.',
    noPrinterConfigured: 'Este aparelho não tem impressora configurada. Peça ao gestor para escolher a impressora no cadastro do aparelho.',
    // ui-ppc#72. Each text stays under the 255 characters of the translation column.
    counterHelp: 'O número mostra os envios do Mercado Livre que ainda precisam ser embalados hoje, os mesmos das etiquetas. Envios já enviados, cancelados ou Full saem da conta sozinhos.',
    noPendingLabelsHint: 'Quando chegar um envio novo, a etiqueta aparece aqui para imprimir.',
    reprintHint: 'Precisa de alguma de novo? Toque em Reimprimir: as etiquetas de hoje saem outra vez.',
    unableRefreshShipments: 'Não foi possível atualizar os envios. O leitor continua funcionando.',
  },
  button: {
    cancel: 'Fechar',
    tryAgain: 'Tentar de novo',
    understood: 'Entendi',
    counterHelpLabel: 'O que este número conta?',
    print: 'Imprimir',
    reprint: 'Reimprimir',
    nothingToPrint: 'Nenhuma etiqueta pendente',
  },
}

// The store's untranslated answer is the key reformatted ("Print On", "Thermal80Hint"): compare without
// spaces and case, so any of its formatting variants counts as missing.
const squash = value => String(value ?? '').replace(/[\s_-]+/g, '').toLowerCase()

export const labelPanelText = (type, key) => {
  const fallback = LABEL_PANEL_DEFAULTS[type]?.[key] || key
  const value = global.t?.t?.('display', type, key)
  if (!value || squash(value) === squash(key)) return fallback
  return value
}
