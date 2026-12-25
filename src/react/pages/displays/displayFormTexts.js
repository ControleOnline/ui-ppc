// Texts of the "Novo/Editar display" form (ui-ppc#70). Keys go through the translation store
// ("display" / "form") so they can be edited per company; until a key has a translation the pt-BR text
// below is shown instead of the raw or formatted key (same rule as routing/routingTexts.js).
const PT_BR = {
  subtitle: 'Configure o nome e o tipo do painel de produção',
  presentationSection: 'Apresentação operacional',
  companyNotFound: 'Empresa não encontrada.',
  saveError: 'Não foi possível salvar o display.',
  createQueueError: 'Não foi possível criar a fila padrão do display.',
  productionHint:
    'Dica: displays de Produção precisam de fila e status vinculados para liberar o botão de adicionar produtos.',
}

const squash = value =>
  String(value ?? '')
    .replace(/[\s_-]+/g, '')
    .toLowerCase()

export const displayFormText = key => {
  const translated = global.t?.t?.('display', 'form', key)
  // The store echoes the key (or a formatted copy of it) while no translation exists.
  const untranslated = !translated || squash(translated) === squash(key)
  return untranslated ? PT_BR[key] || key : translated
}

export const DISPLAY_FORM_TEXT_DEFAULTS = PT_BR
