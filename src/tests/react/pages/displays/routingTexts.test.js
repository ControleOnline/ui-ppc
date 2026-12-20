const {routingText, ROUTING_TEXT_DEFAULTS} = require('../../../../react/pages/displays/routing/routingTexts')
const {afterEach, describe, expect, it} = global

describe('routing card texts (ui-ppc#55)', () => {
  afterEach(() => {
    delete global.t
  })

  it('reads every key from the "display" / "routing" translation store', () => {
    const calls = []
    global.t = {t: (store, type, key) => (calls.push([store, type, key]), `T:${key}`)}
    expect(routingText('title')).toBe('T:title')
    expect(routingText('yes')).toBe('T:yes')
    expect(calls).toEqual([
      ['display', 'routing', 'title'],
      ['display', 'routing', 'yes'],
    ])
  })

  it('shows the pt-BR default while the key is not translated', () => {
    expect(routingText('no')).toBe('Não')
    global.t = {t: (store, type, key) => key}
    expect(routingText('defaultTag')).toBe('Padrão')
    global.t = {t: () => 'Default Tag'}
    expect(routingText('defaultTag')).toBe('Padrão')
    global.t = {t: () => 'fmt', formatMessage: () => 'fmt'}
    expect(routingText('restoreDefault')).toBe('Restaurar padrão')
  })

  it('fills the live summary placeholders, also in translated text', () => {
    const summary = {channelsOn: 2, channelsTotal: 3, inventoriesOn: 1, inventoriesTotal: 4}
    expect(routingText('summary', summary)).toBe(
      'Este display recebe pedidos de 2 de 3 canais, de 1 de 4 depósitos.',
    )
    global.t = {t: () => '{channelsOn}/{channelsTotal} · {inventoriesOn}/{inventoriesTotal} · {missing}'}
    expect(routingText('summary', summary)).toBe('2/3 · 1/4 · {missing}')
  })

  it('keeps pt-BR accents in the defaults', () => {
    expect(ROUTING_TEXT_DEFAULTS.queueLinkWarning).toContain('não foi vinculada')
    expect(Object.values(ROUTING_TEXT_DEFAULTS).join(' ')).not.toMatch(/\bnao\b|\bpadrao\b|\bdeposito/)
  })
})
