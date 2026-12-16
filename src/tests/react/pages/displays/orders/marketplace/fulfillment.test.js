const { describe, expect, it } = global

const { isFulfillmentOrder } = require('../../../../../../react/pages/displays/orders/marketplace/fulfillment')

describe('isFulfillmentOrder (ui-ppc#31)', () => {
  it('detects Full by the Mercado Livre logistic type', () => {
    expect(isFulfillmentOrder({ otherInformations: JSON.stringify({ MercadoLivreShipment: { logistic_type: 'fulfillment' } }) })).toBe(true)
    expect(isFulfillmentOrder({ otherInformations: { MercadoLivreShipment: { logistic_type: 'self_service' } } })).toBe(false)
  })

  it('detects Full by the order status', () => {
    expect(isFulfillmentOrder({ status: { status: 'full' } })).toBe(true)
    expect(isFulfillmentOrder({ status: { status: 'Shipped by Full' } })).toBe(true)
    expect(isFulfillmentOrder({ status: { status: 'shipped' }, otherInformations: '{bad json' })).toBe(false)
  })

  it('keeps Flex, agency and delivery orders', () => {
    expect(isFulfillmentOrder({ otherInformations: { MercadoLivreShipment: { logistic_type: 'xd_drop_off' } } })).toBe(false)
    expect(isFulfillmentOrder(null)).toBe(false)
  })
})
