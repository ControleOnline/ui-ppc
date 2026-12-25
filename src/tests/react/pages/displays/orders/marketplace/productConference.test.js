const { describe, expect, it } = global

const base = '../../../../../../react/pages/displays/orders/marketplace/'
const { parseVariations, resolveColorSwatch } = require(`${base}productVariations`)
const { findProductByCode, pendingProducts, resolveStageScale, summarizePackage } = require(`${base}productConference`)

describe('product conference (ui-ppc#43)', () => {
  it('splits the Mercado Livre variation into blocks with a colour swatch', () => {
    expect(parseVariations('Cor: Preto · Voltagem: 220V')).toEqual([
      { label: 'Cor', value: 'Preto', swatch: '#111111' },
      { label: 'Voltagem', value: '220V' },
    ])
    expect(parseVariations('')).toEqual([])
    expect(resolveColorSwatch('Azul royal')).toBe('#2563EB')
    expect(resolveColorSwatch('Furta-cor')).toBeNull()
  })

  it('removes checked products and finds a product by GTIN or SKU', () => {
    const packing = { products: [
      { order_product_id: 1, name: 'A', sku: 'sku-a' },
      { order_product_id: 2, name: 'B', gtin: '7891234567895' },
    ] }
    expect(pendingProducts(packing, ['1']).map(product => product.name)).toEqual(['B'])
    expect(findProductByCode(pendingProducts(packing), ' SKU-A ').name).toBe('A')
    expect(findProductByCode(pendingProducts(packing), '7891234567895').name).toBe('B')
    expect(findProductByCode(pendingProducts(packing), '999')).toBeNull()
  })

  it('scales the stage from the 1080p TV', () => {
    expect(resolveStageScale(1920)).toBe(1)
    expect(resolveStageScale(390)).toBe(0.42)
  })

  it('summarizes the open package for the "Fechar pacote" view (no per-item scan)', () => {
    const summary = summarizePackage({
      order_id: 5,
      packed: false,
      products: [{ order_product_id: 1, name: 'Camiseta', quantity: 2 }, { product_id: 9, name: 'Boné', quantity: '1' }],
    })
    expect(summary).toMatchObject({ orderId: 5, packed: false, itemCount: 2, totalUnits: 3 })
    expect(summary.items.map(item => item.key)).toEqual(['1', '9-1'])
    expect(summarizePackage(null)).toMatchObject({ itemCount: 0, totalUnits: 0, orderId: null })
  })
})

const { shipmentDetails } = require('../../../../../../react/pages/displays/orders/marketplace/productConference')

describe('shipmentDetails (ui-ppc#73)', () => {
  it('lists order, shipping type, recipient and zip of the scanned label', () => {
    expect(shipmentDetails({ order_id: 7, external_code: '2000012345', mode: 'Flex', receiver_name: 'Maria', zip_code: '07010000' })).toEqual([
      { key: 'order', value: '2000012345' },
      { key: 'mode', value: 'Flex' },
      { key: 'receiver', value: 'Maria' },
      { key: 'zip', value: '07010-000' },
    ])
  })

  it('falls back to the order id and leaves empty fields out', () => {
    expect(shipmentDetails({ order_id: 7 })).toEqual([{ key: 'order', value: '#7' }])
    expect(shipmentDetails(null)).toEqual([])
  })
})
