const { afterEach, describe, expect, it } = global

const { labelPanelText } = require('../../../../../../react/pages/displays/orders/marketplace/labelPanelTexts')

describe('labelPanelText (ui-ppc#114)', () => {
  afterEach(() => {
    delete global.t
  })

  it('shows the pt-BR default when the store answers the formatted key', () => {
    // Same answers Kim saw on 24/12: "Print On" and "Thermal80Hint".
    global.t = { t: (_store, _type, key) => key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, c => c.toUpperCase()) }
    expect(labelPanelText('label', 'printOn')).toBe('Imprimir em')
    expect(labelPanelText('message', 'thermal80Hint')).toBe('A etiqueta vai como imagem ESC/POS de 80 mm (576 pontos), sem margem em branco.')
    expect(labelPanelText('label', 'browserPrint')).toBe('Navegador (PDF)')
  })

  it('shows the default without a translation store and keeps a revised translation', () => {
    expect(labelPanelText('button', 'nothingToPrint')).toBe('Nenhuma etiqueta pendente')
    // Empty state of the modal (Design/UX, ui-ppc#116).
    expect(labelPanelText('message', 'allLabelsPrintedToday')).toBe('Todas as etiquetas de hoje já foram impressas.')
    global.t = { t: () => 'Imprimir na' }
    expect(labelPanelText('label', 'printOn')).toBe('Imprimir na')
  })
})
