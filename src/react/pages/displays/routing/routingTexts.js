// Texts of the "Roteamento de pedidos" card and the display form messages (ui-ppc#55).
// Keys go through the translation store ("display" / "routing") so they can be edited per company;
// until a key is translated the pt-BR text below is shown instead of the raw or formatted key.
// "{name}" placeholders are filled from the params object after translation.
const PT_BR = {
  title: 'Roteamento de pedidos',
  defaultTag: 'Padrão',
  helpLabel: 'Ajuda sobre roteamento de pedidos',
  helpMatch: 'Um item aparece neste display quando o canal do pedido e o depósito do item estão em Sim.',
  helpFull: 'Depósitos Full começam em Não porque o próprio marketplace separa e envia esses pedidos.',
  loading: 'Carregando roteamento',
  loadError: 'Não foi possível carregar o roteamento deste display.',
  retry: 'Tentar novamente',
  summary:
    'Este display recebe pedidos de {channelsOn} de {channelsTotal} canais, de {inventoriesOn} de {inventoriesTotal} depósitos.',
  emptyWarning: 'Nenhum pedido aparecerá neste display. Ligue ao menos um canal e um depósito para salvar.',
  channels: 'Canais de venda',
  warehouses: 'Depósitos',
  warehouse: 'Depósito',
  noWarehouses: 'Nenhum depósito cadastrado para esta empresa.',
  createWarehouse: 'Cadastrar depósito',
  restoreQuestion: 'Voltar ao padrão?',
  restoreConfirm: 'Sim, restaurar',
  cancel: 'Cancelar',
  restoreDefault: 'Restaurar padrão',
  fullHint: 'Full',
  yes: 'Sim',
  no: 'Não',
  exception: 'exceção',
  fineTuneTitle: 'Ajuste fino por depósito e canal',
  fineTuneHelp: 'Toque numa célula para criar uma exceção. Exceção vence; sem exceção, valem canal e depósito juntos.',
  emptyRoutingError: 'Ligue ao menos um canal e um depósito no roteamento de pedidos.',
  queueLinkWarning: 'Display criado, mas a fila não foi vinculada automaticamente. Tente novamente.',
  routingSaveError:
    'Display salvo, mas o roteamento de pedidos não foi gravado. Suas escolhas foram mantidas; tente salvar de novo.',
  savedSuccess: 'Configuração salva. O display já usa as novas regras.',
  saving: 'Salvando...',
  save: 'Salvar',
  create: 'Criar',
}

const formatKey = key =>
  String(key)
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, char => char.toUpperCase())
    .trim()

const fill = (text, params) =>
  params ? String(text).replace(/\{(\w+)\}/g, (match, name) => (name in params ? String(params[name]) : match)) : text

export const routingText = (key, params) => {
  const translator = global.t
  const translated = translator?.t?.('display', 'routing', key)
  const untranslated =
    !translated ||
    translated === key ||
    translated === formatKey(key) ||
    (typeof translator?.formatMessage === 'function' && translated === translator.formatMessage(key))
  return fill(untranslated ? PT_BR[key] || key : translated, params)
}

export const ROUTING_TEXT_DEFAULTS = PT_BR
