import { useEffect, useState } from 'react'
import { useStore } from '@store'
import { resolveProductCoverUrl } from '@controleonline/ui-products/src/react/domain/productMedia'

const normalizeProductId = value => {
  const id = Number(String(value?.id || value?.['@id'] || value || '').replace(/\D+/g, ''))
  return id > 0 ? id : null
}

/** Cover image url of each product, by id, loaded from the products store. */
const useProductCoverUrls = productIds => {
  const productsActions = useStore('products')?.actions
  const [coverUrls, setCoverUrls] = useState({})
  const idsKey = [...new Set((Array.isArray(productIds) ? productIds : [])
    .map(normalizeProductId)
    .filter(Boolean))]
    .sort((left, right) => left - right)
    .join(',')

  useEffect(() => {
    if (!idsKey || !productsActions?.getItems) return undefined

    let cancelled = false
    productsActions.getItems({ id: idsKey.split(','), itemsPerPage: idsKey.split(',').length })
      .then(items => {
        if (cancelled) return
        const next = {}
        ;(Array.isArray(items) ? items : []).forEach(product => {
          const productId = normalizeProductId(product)
          const url = productId ? resolveProductCoverUrl(product) : null
          if (url) next[productId] = url
        })
        setCoverUrls(current => ({ ...current, ...next }))
      })
      .catch(() => {})

    return () => {
      cancelled = true
    }
  }, [idsKey, productsActions])

  return coverUrls
}

export { normalizeProductId }
export default useProductCoverUrls
