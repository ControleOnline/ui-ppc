// Texts of the picking display. Keys go through the translation store (so they can be edited per
// company); until a key is translated the pt-BR text below is shown instead of the raw key.
const PT_BR = {
  title: 'Separação',
  printLabel: 'Etiqueta',
  closePackage: 'OK',
  packedTitle: 'Pacote embalado',
  undoPacking: 'Desfazer',
  packageTitle: 'Pacote',
  items: 'itens',
  packageAlreadyClosed: 'Este pacote já foi fechado',
  packageHint: 'Embalado ao bipar a etiqueta. Desfaça em alguns segundos se for engano.',
  printedAgain: 'Etiqueta já impressa · reimprimir',
  together: 'Vão juntos',
  printLabelHint: 'Imprimir a etiqueta só deste produto',
  closePacking: 'Voltar para a separação',
  subtitle: 'Produtos de todos os pedidos pendentes de envio (sem Full)',
  toPick: 'a separar',
  units: 'un.',
  picked: 'separados',
  scannerReady: 'Leitor pronto',
  pendingTitle: 'A separar',
  scanHint: 'Bipe o código de barras do produto',
  pickedTitle: 'Separados',
  pickedOf: 'separado',
  of: 'de',
  left: 'faltam',
  orders: 'pedidos',
  sku: 'SKU',
  ean: 'EAN',
  noEan: 'sem EAN',
  toPickBox: 'A separar',
  pickedBox: 'Já separado',
  leftBox: 'Falta',
  howMany: 'Quantos você separou agora?',
  confirm: 'Confirmar (Enter)',
  pickAll: 'Separei todos',
  quantityHint: 'Vazio + Enter = todos os que faltam. Bipar outro produto troca a tela.',
  back: 'Voltar à lista',
  undoOne: 'Corrigir: tirar 1',
  alreadyPicked: 'Já separado',
  notInList: 'Produto fora da lista',
  unknownCode: 'Código não encontrado',
  notInListText: 'não está em nenhum pedido pendente de envio.',
  notInListHint: 'Pode ser de um pedido Full, já enviado ou cancelado.',
  unknownCodeHint: 'Nenhum produto tem este código. Busque pelo SKU ou nome e associe o código ao produto certo.',
  searchLabel: 'Buscar pelo SKU ou nome',
  searchPlaceholder: 'Ex.: hub usb preto',
  linkCode: 'Associar o código e abrir',
  open: 'Abrir',
  autoClose: 'Fecha sozinho em 15 s ou no próximo bip.',
  chooseTitle: 'Qual variação você bipou?',
  chooseHint: 'Este código vale para mais de um produto ou variação da lista. Toque no certo.',
  doneTitle: 'Separação concluída',
  doneText: 'Todos os produtos dos envios pendentes foram separados. Siga para o display de embalagem e bipe as etiquetas.',
  emptyTitle: 'Nada para separar agora',
  emptyText: 'Não há envios pendentes do Mercado Livre (Flex, agência ou coleta).',
  pickedToast: 'separados',
  completeToast: 'separado ✓',
  saveError: 'Não foi possível gravar. Confira a conexão e tente de novo.',
  loadError: 'Não foi possível carregar a lista. Tentando de novo…',
  loading: 'Carregando a lista de separação…',
  invalidQuantity: 'Digite uma quantidade maior que zero.',
}

const formatKey = key => String(key).replace(/([A-Z])/g, ' $1').replace(/^./, char => char.toUpperCase()).trim()

export const pt = key => {
  const translated = global.t?.t?.('display', 'picking', key)
  if (!translated || translated === key || translated === formatKey(key) || translated === global.t?.formatMessage?.(key)) {
    return PT_BR[key] || key
  }
  return translated
}
