const {
  describeScanAlert,
  formatOrderIds,
  isBlockingScanAlert,
  resolveDanfeCaption,
  resolveWaitingCaption,
  toScanAlert,
} = require('../../../../../../react/pages/displays/orders/marketplace/scanAlert')

const { beforeEach, describe, expect, it } = global

const TEXTS = {
  'label.code': 'Código',
  'label.order': 'Pedido',
  'label.waitingInvoice': 'aguardando NF-e',
  'label.waitingRelease': 'aguardando liberação do ML',
  'message.codeNotPendingLabel': 'não corresponde a nenhuma etiqueta pendente.',
  'message.orderCancelledDoNotShip': 'venda CANCELADA. Não envie.',
  'message.orderAlreadyShipped': 'este envio já saiu.',
  'message.fullOrderLogistics': 'Pedido Full: a logística é do Mercado Livre',
  'message.danfeNotPrinted': 'Só a etiqueta (sem DANFE)',
  'message.danfePrintedWithLabel': 'Etiqueta + DANFE simplificada',
}

describe('marketplace scan alerts (ui-ppc#23)', () => {
  beforeEach(() => {
    global.t = { t: (store, type, key) => TEXTS[`${type}.${key}`] || key }
  })

  it('keeps every order of a pack', () => {
    expect(toScanAlert('123', { reason: 'cancelled', order_id: 10, order_ids: [10, 11] }).orderIds).toEqual([10, 11])
    expect(formatOrderIds([10, 11])).toBe('#10 + #11')
  })

  it('warns loudly about cancelled sales', () => {
    const alert = toScanAlert('48844580214', { found: false, reason: 'cancelled', order_id: 10 })
    expect(isBlockingScanAlert(alert)).toBe(true)
    expect(describeScanAlert(alert)).toBe('Pedido #10: venda CANCELADA. Não envie.')
  })

  it('warns about parcels that already left', () => {
    const alert = toScanAlert('1', { reason: 'already_shipped', order_ids: [12] })
    expect(isBlockingScanAlert(alert)).toBe(true)
    expect(describeScanAlert(alert)).toBe('Pedido #12: este envio já saiu.')
  })

  it('explains Full shipments and unknown codes without blocking', () => {
    expect(isBlockingScanAlert(toScanAlert('1', { reason: 'not_a_label_shipment', order_id: 3 }))).toBe(false)
    expect(describeScanAlert(toScanAlert('1', { reason: 'not_a_label_shipment', order_id: 3 }))).toBe('Pedido Full: a logística é do Mercado Livre (#3)')
    expect(describeScanAlert(toScanAlert('ABC', null))).toBe('Código ABC não corresponde a nenhuma etiqueta pendente.')
  })

  it('lists the labels Mercado Livre has not released yet', () => {
    expect(resolveWaitingCaption({ invoice_pending: 1, buffered: 8 })).toBe('1 aguardando NF-e · 8 aguardando liberação do ML')
    expect(resolveWaitingCaption({})).toBe('')
    expect(resolveWaitingCaption(undefined)).toBe('')
  })

  it('shows the DANFE option of the company', () => {
    expect(resolveDanfeCaption(false)).toBe('Só a etiqueta (sem DANFE)')
    expect(resolveDanfeCaption(true)).toBe('Etiqueta + DANFE simplificada')
    expect(resolveDanfeCaption(null)).toBe('')
  })
})
