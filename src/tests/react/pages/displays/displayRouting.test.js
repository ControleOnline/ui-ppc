const {
  normalizeIntegrationKey,
  normalizeRoutingMatrix,
  orderMatchesRouting,
  routingSavePayload,
} = require('../../../../react/pages/displays/displayRouting')
const {describe, expect, it} = global

const matrix = normalizeRoutingMatrix({
  channels: [
    {key: 'mercadolivre', label: 'Mercado Livre', enabled: true},
    {key: 'amazon', label: 'Amazon', enabled: false},
  ],
  inventories: [
    {id: 10, name: 'Mercado Livre Full', type: 'fulfillment', fulfillment: true, enabled: false},
    {id: 11, name: 'Depósito Jagunços', type: 'own', enabled: true},
  ],
})

describe('display routing matrix (ui-ppc#55)', () => {
  it('normalizes channel keys like the backend', () => {
    expect(normalizeIntegrationKey('MercadoLivre')).toBe('mercadolivre')
    expect(normalizeIntegrationKey('mercado-livre')).toBe('mercadolivre')
    expect(normalizeIntegrationKey('99 Food')).toBe('food99')
  })

  it('display only Mercado Livre excludes Amazon orders', () => {
    expect(orderMatchesRouting({app: 'MercadoLivre', orderProducts: [{outInventory: '/inventories/11'}]}, matrix)).toBe(true)
    expect(orderMatchesRouting({app: 'Amazon', orderProducts: [{outInventory: '/inventories/11'}]}, matrix)).toBe(false)
    expect(orderMatchesRouting({app: 'Shopee', orderProducts: []}, matrix)).toBe(false)
  })

  it('order only from the disabled Full warehouse stays out', () => {
    expect(orderMatchesRouting({app: 'MercadoLivre', orderProducts: [{outInventory: '/inventories/10'}]}, matrix)).toBe(false)
    expect(
      orderMatchesRouting(
        {app: 'MercadoLivre', orderProducts: [{outInventory: '/inventories/10'}, {outInventory: {id: 11}}]},
        matrix,
      ),
    ).toBe(true)
    expect(orderMatchesRouting({app: 'MercadoLivre', orderProducts: [{}]}, matrix)).toBe(true)
  })

  it('builds the save payload from the checkboxes', () => {
    expect(routingSavePayload({providerId: 5, displayId: 7, matrix})).toEqual({
      provider_id: 5,
      display_id: 7,
      channels: {mercadolivre: true, amazon: false},
      inventories: {10: false, 11: true},
    })
  })
})
