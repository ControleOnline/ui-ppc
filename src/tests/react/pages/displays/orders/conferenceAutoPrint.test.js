const {
  appendPendingConferenceAutoPrintJob,
  AUTO_PRINT_FILTER_FLEX,
  AUTO_PRINT_FILTER_NOT_FULL,
  getOrderLogisticType,
  isOrdersMessageForCompany,
  shouldAutoPrintOrder,
  buildConferenceAutoPrintMessageFingerprint,
  decodeOrderOtherInformations,
  isConferenceOrderPrinted,
  isRelevantConferenceAutoPrintMessage,
  removePendingConferenceAutoPrintJob,
} = require('../../../../../react/pages/displays/orders/conferenceAutoPrint')

const { describe, expect, it } = global

describe('conferenceAutoPrint helpers', () => {
  it('detects websocket messages that should trigger auto conference print', () => {
    expect(
      isRelevantConferenceAutoPrintMessage({
        store: 'orders',
        event: 'order.created',
        realStatus: 'open',
        order: 123,
        alertSound: true,
      }),
    ).toBe(true)

    expect(
      isRelevantConferenceAutoPrintMessage({
        store: 'orders',
        event: 'order.updated',
        realStatus: 'open',
        order: 123,
        alertSound: true,
      }),
    ).toBe(false)
  })

  it('reads the conference print mark from otherInformations', () => {
    expect(
      isConferenceOrderPrinted({
        otherInformations: JSON.stringify({
          conference_print: {
            printed: true,
            printed_at: '2026-04-27T12:00:00+00:00',
          },
        }),
      }),
    ).toBe(true)

    expect(
      decodeOrderOtherInformations({
        otherInformations: '{"conference_print":{"printed":false}}',
      }),
    ).toEqual({
      conference_print: {
        printed: false,
      },
    })
  })

  it('deduplicates pending jobs and removes settled entries', () => {
    expect(
      appendPendingConferenceAutoPrintJob(['12'], '/orders/12'),
    ).toEqual(['12'])

    expect(
      appendPendingConferenceAutoPrintJob(['12'], '/orders/15'),
    ).toEqual(['12', '15'])

    expect(
      removePendingConferenceAutoPrintJob(['12', '15'], '/orders/12'),
    ).toEqual(['15'])
  })

  it('builds stable fingerprints for repeated order created events', () => {
    expect(
      buildConferenceAutoPrintMessageFingerprint({
        store: 'orders',
        event: 'order.created',
        company: 99,
        order: 10,
        sentAt: '2026-04-27T09:00:00+00:00',
        alertSound: true,
      }),
    ).toBe(
      buildConferenceAutoPrintMessageFingerprint({
        store: 'orders',
        event: 'order.created',
        company: '/people/99',
        order: '/orders/10',
        sentAt: '2026-04-27T09:00:00+00:00',
        alertSound: 1,
      }),
    )
  })
})

describe('auto print by logistic type (ui-ppc#83)', () => {
  const order = type => ({ otherInformations: JSON.stringify({ MercadoLivreShipment: { logistic_type: type } }) })

  it('reads the logistic type of the order', () => {
    expect(getOrderLogisticType(order('Self_Service'))).toBe('self_service')
    expect(getOrderLogisticType({})).toBe('')
  })

  it('prints only Flex/agência in the picking display', () => {
    ;['self_service', 'xd_drop_off', 'cross_docking', 'drop_off'].forEach(type => {
      expect(shouldAutoPrintOrder(order(type), AUTO_PRINT_FILTER_FLEX)).toBe(true)
    })
    expect(shouldAutoPrintOrder(order('fulfillment'), AUTO_PRINT_FILTER_FLEX)).toBe(false)
    expect(shouldAutoPrintOrder({}, AUTO_PRINT_FILTER_FLEX)).toBe(false)
    expect(shouldAutoPrintOrder(null, AUTO_PRINT_FILTER_FLEX)).toBe(false)
  })

  it('never prints Full, but keeps other channels in the conference display', () => {
    expect(shouldAutoPrintOrder(order('fulfillment'), AUTO_PRINT_FILTER_NOT_FULL)).toBe(false)
    expect(shouldAutoPrintOrder(order('self_service'), AUTO_PRINT_FILTER_NOT_FULL)).toBe(true)
    expect(shouldAutoPrintOrder({ status: { status: 'Full' } }, AUTO_PRINT_FILTER_NOT_FULL)).toBe(false)
    expect(shouldAutoPrintOrder({}, AUTO_PRINT_FILTER_NOT_FULL)).toBe(true)
    expect(shouldAutoPrintOrder(null, AUTO_PRINT_FILTER_NOT_FULL)).toBe(true)
    expect(shouldAutoPrintOrder(order('fulfillment'))).toBe(true)
  })

  it('matches order messages to the company', () => {
    expect(isOrdersMessageForCompany({ company: '/people/5' }, 5)).toBe(true)
    expect(isOrdersMessageForCompany({ company: { id: 6 } }, 5)).toBe(false)
    expect(isOrdersMessageForCompany({}, 5)).toBe(true)
  })
})
