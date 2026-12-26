const {displayFormText, DISPLAY_FORM_TEXT_DEFAULTS} = require('../../../../react/pages/displays/displayFormTexts')
const {STATUS_INDICATOR_OPTIONS, QUEUE_IDENTIFICATION_OPTIONS} = require('../../../../react/utils/displayPresentation')
const {afterEach, describe, expect, it} = global

describe('display form texts (ui-ppc#70)', () => {
  afterEach(() => {
    delete global.t
  })

  it('reads every key from the "display" / "form" translation store', () => {
    const calls = []
    global.t = {t: (store, type, key) => (calls.push([store, type, key]), `T:${key}`)}
    expect(displayFormText('subtitle')).toBe('T:subtitle')
    expect(calls).toEqual([['display', 'form', 'subtitle']])
  })

  it('shows the pt-BR default while the key is not translated', () => {
    expect(displayFormText('subtitle')).toBe('Configure o nome e o tipo do painel de produção')
    global.t = {t: (store, type, key) => key}
    expect(displayFormText('saveError')).toBe('Não foi possível salvar o display.')
    global.t = {t: () => 'Product Hint'}
    expect(displayFormText('productHint')).toBe('productHint')
    global.t = {t: () => 'Production Hint'}
    expect(displayFormText('productionHint')).toContain('botão de adicionar produtos')
  })

  it('keeps pt-BR accents and no English option labels', () => {
    expect(Object.values(DISPLAY_FORM_TEXT_DEFAULTS).join(' ')).not.toMatch(/\bnao\b|\bpadrao\b|producao|botao|possivel/)
    const labels = [...STATUS_INDICATOR_OPTIONS, ...QUEUE_IDENTIFICATION_OPTIONS].map(option => option.label)
    expect(labels).toContain('Ponto')
    expect(labels).not.toContain('Bullet')
  })
})
