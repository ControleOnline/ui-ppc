// Sales channels of the shipping conference (ui-ppc#22): name, brand colours and the mark shown on the
// "worked today" list. The `channel` field comes from the API (unit contract of ui-ppc#22); rows from before
// it existed are Mercado Livre. Brand colours are the companies' own and stay the same in light and dark.

export const CHANNEL_MERCADO_LIVRE = 'mercadolivre'
export const CHANNEL_SHOPEE = 'shopee'
export const CHANNEL_AMAZON = 'amazon'

const BRANDS = {
  [CHANNEL_MERCADO_LIVRE]: { label: 'Mercado Livre', mark: 'ML', background: '#FFE600', color: '#2D3277' },
  [CHANNEL_SHOPEE]: { label: 'Shopee', mark: 'S', background: '#EE4D2D', color: '#FFFFFF' },
  [CHANNEL_AMAZON]: { label: 'Amazon', mark: 'a', background: '#232F3E', color: '#FF9900' },
}

const FALLBACK_BRAND = { label: '', mark: '•', background: '#6B7280', color: '#FFFFFF' }

export const normalizeChannel = value => {
  const channel = String(value || CHANNEL_MERCADO_LIVRE).trim().toLowerCase().replace(/[\s_-]/g, '')
  return channel === 'mercadolibre' || channel === 'ml' ? CHANNEL_MERCADO_LIVRE : channel
}

export const resolveBrand = channel => {
  const key = normalizeChannel(channel)
  const brand = BRANDS[key]
  if (brand) return { key, ...brand }
  return { key, ...FALLBACK_BRAND, label: key ? key.charAt(0).toUpperCase() + key.slice(1) : '' }
}
