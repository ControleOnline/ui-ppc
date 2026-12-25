const { describe, expect, it } = global

const {
  COUNTER_STATE_COUNT,
  COUNTER_STATE_EMPTY,
  COUNTER_STATE_ERROR,
  COUNTER_STATE_LOADING,
  SUMMARY_STATUS_ERROR,
  SUMMARY_STATUS_LOADING,
  SUMMARY_STATUS_READY,
  resolveShipmentCounter,
} = require('../../../../../../react/pages/displays/orders/marketplace/shipmentCounter')
const { labelPanelText } = require('../../../../../../react/pages/displays/orders/marketplace/labelPanelTexts')

describe('resolveShipmentCounter (ui-ppc#72)', () => {
  it('company 21 with shipments/pending total 0 shows "Nada para embalar"', () => {
    // Answer seen on 21/12: total 0, unprinted 0, while the old header showed 8.
    const counter = resolveShipmentCounter({ summary: { total: 0, unprinted: 0 }, status: SUMMARY_STATUS_READY })
    expect(counter).toEqual({ state: COUNTER_STATE_EMPTY, value: 0, labelKey: 'nothingToPack' })
    expect(labelPanelText('label', counter.labelKey)).toBe('Nada para embalar')
  })

  it('uses the same total as the labels modal ("envios pendentes")', () => {
    expect(resolveShipmentCounter({ summary: { total: 8, unprinted: 1 }, status: SUMMARY_STATUS_READY }))
      .toEqual({ state: COUNTER_STATE_COUNT, value: 8, labelKey: 'shipmentsToPack' })
    expect(resolveShipmentCounter({ summary: { total: '1' }, status: SUMMARY_STATUS_READY }).labelKey).toBe('shipmentToPack')
  })

  it('never shows an old number as current: skeleton while loading, "—" on error', () => {
    expect(resolveShipmentCounter({ summary: { total: 8 }, status: SUMMARY_STATUS_LOADING }))
      .toEqual({ state: COUNTER_STATE_LOADING, value: null, labelKey: 'shipmentsToPack' })
    expect(resolveShipmentCounter({ summary: { total: 8 }, status: SUMMARY_STATUS_ERROR }))
      .toEqual({ state: COUNTER_STATE_ERROR, value: '—', labelKey: 'shipmentsToPack' })
  })

  it('treats an invalid total as zero', () => {
    expect(resolveShipmentCounter({ summary: { total: 'x' }, status: SUMMARY_STATUS_READY }).state).toBe(COUNTER_STATE_EMPTY)
    expect(resolveShipmentCounter({ summary: null, status: SUMMARY_STATUS_READY }).state).toBe(COUNTER_STATE_EMPTY)
  })

  it('new display texts have pt-BR defaults under the 255 chars of the translation column', () => {
    const keys = [
      ['label', 'shipmentsToPack', 'envios para embalar'],
      ['label', 'nothingToPack', 'Nada para embalar'],
      ['button', 'tryAgain', 'Tentar de novo'],
      ['button', 'understood', 'Entendi'],
      ['message', 'unableRefreshShipments', 'Não foi possível atualizar os envios. O leitor continua funcionando.'],
    ]
    keys.forEach(([type, key, text]) => expect(labelPanelText(type, key)).toBe(text))
    ;['counterHelp', 'noPendingLabelsHint'].forEach(key => {
      const text = labelPanelText('message', key)
      expect(text).not.toBe(key)
      expect(text.length).toBeLessThanOrEqual(255)
    })
  })
})
