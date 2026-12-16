// Variations of a Mercado Livre order item ("Cor: Preto · Voltagem: 220V") as large blocks on the TV.

// Colour names used by Mercado Livre sellers mapped to a swatch. Unknown colours show without a swatch.
const COLOR_SWATCHES = {
  preto: '#111111',
  branco: '#FFFFFF',
  cinza: '#9CA3AF',
  'cinza escuro': '#4B5563',
  prata: '#C0C0C0',
  grafite: '#3F3F46',
  azul: '#2563EB',
  'azul marinho': '#1E3A8A',
  'azul claro': '#7DD3FC',
  vermelho: '#DC2626',
  verde: '#16A34A',
  'verde militar': '#4D5D2A',
  amarelo: '#FACC15',
  laranja: '#F97316',
  rosa: '#EC4899',
  roxo: '#7C3AED',
  lilás: '#C4B5FD',
  lilas: '#C4B5FD',
  marrom: '#78350F',
  bege: '#E7D7B9',
  dourado: '#D4AF37',
  vinho: '#7F1D1D',
  transparente: 'transparent',
}

const COLOR_LABELS = ['cor', 'color', 'cor principal', 'cor da armação', 'cor do produto']

const normalize = value => String(value || '').trim().toLowerCase().replace(/\s+/g, ' ')

export const resolveColorSwatch = value => {
  const name = normalize(value)
  if (!name) return null
  if (COLOR_SWATCHES[name]) return COLOR_SWATCHES[name]
  // "Preto fosco", "Azul royal": the first known word still gives the swatch.
  const known = Object.keys(COLOR_SWATCHES)
    .sort((left, right) => right.length - left.length)
    .find(color => name.startsWith(`${color} `))
  return known ? COLOR_SWATCHES[known] : null
}

/** "Cor: Preto · Tamanho: M" → [{label: 'Cor', value: 'Preto', swatch: '#111111'}, {label: 'Tamanho', value: 'M'}]. */
export const parseVariations = variation => {
  if (Array.isArray(variation)) {
    return variation
      .map(item => ({ label: String(item?.label || item?.name || '').trim(), value: String(item?.value || item?.value_name || '').trim() }))
      .filter(item => item.value)
      .map(item => withSwatch(item))
  }

  return String(variation || '')
    .split(/\s*[·|;]\s*|\s*,\s+(?=[^,:]+:)/)
    .map(part => part.trim())
    .filter(Boolean)
    .map(part => {
      const separator = part.indexOf(':')
      if (separator < 0) return { label: '', value: part }
      return { label: part.slice(0, separator).trim(), value: part.slice(separator + 1).trim() }
    })
    .filter(item => item.value)
    .map(item => withSwatch(item))
}

const withSwatch = item => {
  const swatch = COLOR_LABELS.includes(normalize(item.label)) ? resolveColorSwatch(item.value) : null
  return swatch ? { ...item, swatch } : item
}
