// Pure helpers of the picking display (no React), ui-ppc#41.

/** A burst of 8+ digits (EAN/UPC/GTIN) or any letter is a scanned code, never a typed quantity. */
export const looksLikeCode = value => {
  const text = String(value || '').trim()
  return /^\d{8,}$/.test(text) || /[^\d.,]/.test(text)
}

/** Typed quantity; empty means "everything that is left". Null when it is not a positive number. */
export const parseQuantity = (value, remaining) => {
  const text = String(value || '').trim().replace(',', '.')
  if (text === '') return remaining > 0 ? remaining : null
  const quantity = Number(text)
  return Number.isFinite(quantity) && quantity > 0 ? quantity : null
}

export const formatQuantity = value => {
  const quantity = Number(value || 0)
  return Number.isInteger(quantity) ? String(quantity) : quantity.toLocaleString('pt-BR')
}

/** Groups whose name, SKU or variation contain every word typed. */
export const searchGroups = (groups, query) => {
  const words = String(query || '').toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) return []
  return (Array.isArray(groups) ? groups : []).filter(group => {
    const haystack = `${group?.name || ''} ${group?.sku || ''} ${group?.variation || ''}`.toLowerCase()
    return words.every(word => haystack.includes(word))
  })
}

export const normalizeBoard = response => ({
  groups: Array.isArray(response?.groups) ? response.groups : [],
  totals: {
    pendingGroups: Number(response?.totals?.pending_groups || 0),
    pendingUnits: Number(response?.totals?.pending_units || 0),
    pickedGroups: Number(response?.totals?.picked_groups || 0),
    shipments: Number(response?.totals?.shipments || 0),
  },
})

// Colour words of the variation get a swatch (the display is read from 2–3 m away).
const SWATCHES = {
  preto: '#1F1F1F', preta: '#1F1F1F', branco: '#FFFFFF', branca: '#FFFFFF', cinza: '#9CA3AF', prata: '#C0C0C0',
  azul: '#3B82F6', vermelho: '#DC2626', vermelha: '#DC2626', verde: '#16A34A', amarelo: '#FACC15', amarela: '#FACC15',
  rosa: '#F472B6', roxo: '#7C3AED', roxa: '#7C3AED', laranja: '#F97316', marrom: '#7C4A21', bege: '#E7D7B9',
  dourado: '#B8892E', dourada: '#B8892E', lilás: '#C4B5FD', vinho: '#7F1D1D', grafite: '#4B5563', transparente: null,
}

export const swatchOf = variation => {
  const label = String(variation?.label || '').toLowerCase()
  if (label && !/cor|color/.test(label)) return null
  const first = String(variation?.value || '').toLowerCase().split(/[\s-]+/)[0]
  return SWATCHES[first] || null
}
