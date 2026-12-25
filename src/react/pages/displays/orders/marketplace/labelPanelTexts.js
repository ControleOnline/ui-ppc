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
    labelFormat: 'Formato',
    a4FourPerSheet: 'A4 (4 por folha)',
    thermalRoll: 'Térmica contínua',
    printOn: 'Imprimir em',
    browserPrint: 'Navegador (PDF)',
    printerOfDevice: 'Impressora deste aparelho',
  },
  message: {
    labelsLayoutHint: 'A4 com 4 etiquetas por folha ou térmica contínua, na ordem de postagem.',
    thermal80Hint: 'A etiqueta vai como imagem ESC/POS de 80 mm (576 pontos), sem margem em branco.',
    unableGenerateLabels: 'Não foi possível gerar as etiquetas. Tente de novo.',
    labelsSentToPrinter: 'etiquetas enviadas para a impressora.',
    labelsFailed: 'com falha.',
    noPendingLabels: 'Nenhuma etiqueta pendente',
    allLabelsPrintedToday: 'Todas as etiquetas de hoje já foram impressas.',
    noPrinterConfigured: 'Este aparelho não tem impressora configurada. Peça ao gestor para escolher a impressora no cadastro do aparelho.',
  },
  button: {
    cancel: 'Fechar',
    print: 'Imprimir',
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
