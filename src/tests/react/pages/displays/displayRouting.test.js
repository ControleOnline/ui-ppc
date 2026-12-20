const {
  cellEnabled,
  isCellException,
  isDefaultRouting,
  restoreDefaultRouting,
  routingSummary,
  toggleRoutingCell,
  toggleRoutingEntry,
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

  describe('screen rules of the accepted prototype', () => {
    const loaded = normalizeRoutingMatrix({
      display_id: 7,
      channels: [
        {key: 'mercadolivre', label: 'Mercado Livre', enabled: true},
        {key: 'amazon', label: 'Amazon', enabled: true},
      ],
      inventories: [
        {id: 10, name: 'Mercado Livre Full', fulfillment: true, enabled: false},
        {id: 11, name: 'Estoque loja', enabled: true},
      ],
      rows: [
        {display_id: 7, inventory_id: 11, integration_key: 'amazon', enabled: false},
        {display_id: 8, inventory_id: 11, integration_key: 'mercadolivre', enabled: false},
        {display_id: null, inventory_id: 10, integration_key: 'mercadolivre', enabled: false},
        {display_id: 7, inventory_id: null, integration_key: '', enabled: true},
      ],
    })

    it('keeps only exact cells of this display (editable) and of the company', () => {
      expect(loaded.displayId).toBe(7)
      expect(loaded.cells).toEqual({'11:amazon': false})
      expect(loaded.companyCells).toEqual({'10:mercadolivre': false})
    })

    it('exact cell wins over the gates; otherwise channel AND warehouse', () => {
      expect(cellEnabled(loaded, 11, 'amazon')).toBe(false)
      expect(isCellException(loaded, 11, 'amazon')).toBe(true)
      expect(cellEnabled(loaded, 11, 'mercadolivre')).toBe(true)
      // Company cell equal to the gate is not an exception.
      expect(isCellException(loaded, 10, 'mercadolivre')).toBe(false)
      expect(cellEnabled(loaded, 10, 'amazon')).toBe(false)
    })

    it('shows "Padrão" only for every channel on, Full off and no exception', () => {
      expect(isDefaultRouting(loaded)).toBe(false)
      const restored = restoreDefaultRouting(loaded)
      expect(isDefaultRouting(restored)).toBe(true)
      expect(restored.cells).toEqual({'11:amazon': true, '10:mercadolivre': false})
      expect(isDefaultRouting(toggleRoutingEntry(restored, 'channels', 'amazon'))).toBe(false)
    })

    it('summarises and blocks saving when a gate is fully closed', () => {
      expect(routingSummary(loaded)).toEqual({channelsOn: 2, channelsTotal: 2, inventoriesOn: 1, inventoriesTotal: 2, empty: false})
      const noWarehouse = toggleRoutingEntry(loaded, 'inventories', 11)
      expect(routingSummary(noWarehouse).empty).toBe(true)
    })

    it('sends display cells as rows and conference respects them', () => {
      const edited = toggleRoutingCell(loaded, 10, 'amazon')
      expect(cellEnabled(edited, 10, 'amazon')).toBe(true)
      expect(routingSavePayload({providerId: 5, displayId: 7, matrix: edited}).rows).toEqual([
        {display_id: 7, inventory_id: 11, integration_key: 'amazon', enabled: false},
        {display_id: 7, inventory_id: 10, integration_key: 'amazon', enabled: true},
      ])
      expect(orderMatchesRouting({app: 'Amazon', orderProducts: [{outInventory: '/inventories/11'}]}, edited)).toBe(false)
      expect(orderMatchesRouting({app: 'Amazon', orderProducts: [{outInventory: '/inventories/10'}]}, edited)).toBe(true)
    })

    it('new display sends no rows', () => {
      expect(routingSavePayload({providerId: 5, displayId: null, matrix: loaded}).rows).toBeUndefined()
    })
  })
})
