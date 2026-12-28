// Texts of the product conference (translation store "display"). Until a translation is revised the
// screen shows the Portuguese default instead of the formatted key, so the TV never shows "scan The Label".
const DEFAULTS = {
  title: {
    shippingConference: 'Expedição · Conferência',
    workedToday: 'Trabalhados hoje',
  },
  label: {
    scannerReady: 'Leitor pronto',
    scannedLabel: 'Etiqueta bipada',
    unit: 'unidade',
    units: 'unidades',
    productOf: 'Produto',
    ofShipment: 'do envio',
    labelsCached: 'etiquetas já guardadas',
    picked: 'Separado',
    detailOrder: 'Pedido',
    detailMode: 'Envio',
    detailReceiver: 'Para',
    detailZip: 'CEP',
  },
  message: {
    scanTheLabel: 'Bipe a etiqueta',
    shipmentProductsAppearHere: 'Os produtos do envio aparecem aqui',
    alreadySeparatedBefore: 'Já separado antes',
    scanNextLabel: 'Bipe a próxima etiqueta',
    scanProductOrNextLabel: 'Bipe o produto para tirar da lista ou a próxima etiqueta',
    alertCancelledTitle: 'Venda cancelada',
    alertCancelledText: 'Não embale nem envie este pacote',
    alertFullTitle: 'Pedido Full',
    alertFullText: 'A logística é do Mercado Livre',
    alertShippedTitle: 'Pacote já enviado',
    alertShippedText: 'Este envio já saiu do galpão',
    alertUnknownTitle: 'Código não reconhecido',
    alertUnknownText: 'Não é uma etiqueta pendente',
    alertAutoDismiss: 'Some sozinho em alguns segundos ou no próximo bipe',
  },
}

export const conferenceText = (type, key) => {
  const fallback = DEFAULTS[type]?.[key] || key
  const translator = global.t
  const value = translator?.t?.('display', type, key)
  if (!value) return fallback
  const untranslated = typeof translator?.formatMessage === 'function' ? translator.formatMessage(key) : null
  return value === untranslated || value === key ? fallback : value
}

export const CONFERENCE_TEXT_DEFAULTS = DEFAULTS
