// Texts of the product assistant (translation store "assistant", app-community#2141). Until a key is
// translated the pt-BR text below is shown instead of the raw key (same rule as scannerTexts).
const DEFAULTS = {
  title: {
    assistant: 'Assistente',
    summary: 'Resumo',
    details: 'Detalhes',
    settings: 'Assistente de produto',
    whatShows: 'O que o assistente mostra',
    suppliers: 'Fornecedores',
    lastPurchases: 'Últimos pedidos de compra',
    whereIs: 'Onde está',
    howSuggestion: 'Como calculamos a sugestão',
  },
  label: {
    stock: 'Em estoque',
    purchased: 'Já comprado',
    suggestion: 'Comprar',
    addresses: 'Onde está',
    suppliers: 'Fornecedores',
    last_purchases: 'Últimos pedidos',
    product: 'Produto',
    label: 'Etiqueta',
    sku: 'SKU',
    ean: 'EAN',
    order: 'Pedido',
    labelQuantity: 'Qtd. na etiqueta',
    lastPrice: 'Última compra',
    leadTime: 'Prazo',
    days: 'dias',
    company: 'Empresa',
    app: 'Aplicativo',
    showButton: 'Mostrar botão',
    canClose: 'Usuário pode fechar o assistente',
    overlay: 'Fora do aplicativo (Android)',
    overlayHint: 'Mantém o botão sobre os outros apps no Android. Em iPhone e computador, fica só dentro do app.',
    tabSummary: 'Resumo',
    tabDetails: 'Detalhes',
    units: 'un',
    noSuppliers: 'Nenhum fornecedor cadastrado',
    noPurchases: 'Nenhum pedido de compra recente',
    minimumShort: 'mín.',
    maximumShort: 'máx.',
    aiFallback: 'IA',
  },
  message: {
    position: 'Posição = em estoque + em trânsito − reservado + já comprado',
    belowMinimum: 'A posição está abaixo do mínimo: compramos até o máximo.',
    enough: 'A posição cobre o mínimo: não precisa comprar agora.',
    noMinimum: 'Produto sem estoque mínimo definido: sem sugestão de compra.',
    notFound: 'Código não encontrado',
    notFoundHint: 'Confira o código ou digite de novo.',
    offline: 'Sem conexão',
    offlineHint: 'Verifique a internet e tente de novo.',
    loadError: 'Não foi possível consultar o produto.',
    hidden: 'Assistente oculto até você abrir o app de novo.',
    dragToClose: 'Solte aqui para ocultar',
    saved: 'Configuração salva',
    saveError: 'Não foi possível salvar a configuração.',
    typeCode: 'Ou digite o código',
  },
  button: {
    scanAnother: 'Escanear outro',
    tryAgain: 'Tentar de novo',
    undo: 'Desfazer',
    close: 'Fechar',
    back: 'Voltar',
    save: 'Salvar',
    search: 'Consultar',
    openScanner: 'Abrir o assistente de produto',
    explain: 'Como é calculado',
  },
}

export const assistantText = (type, key) => {
  const fallback = DEFAULTS[type]?.[key] || key
  const translator = global.t
  const value = translator?.t?.('assistant', type, key)
  if (!value) return fallback
  const untranslated = typeof translator?.formatMessage === 'function' ? translator.formatMessage(key) : null
  return value === untranslated || value === key ? fallback : value
}

export const ASSISTANT_TEXT_DEFAULTS = DEFAULTS
