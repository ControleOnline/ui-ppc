import { useEffect, useState } from 'react'
import { api } from '@controleonline/ui-common/src/api'

/** Catalogue record of the product open on the detail (sale price, description, photos). Null until read. */
const useProductRecord = productId => {
  const [result, setResult] = useState({ id: null, product: null })

  useEffect(() => {
    if (!productId) return undefined
    let active = true
    api.fetch(`/products/${productId}`)
      .then(product => {
        if (active) setResult({ id: productId, product })
      })
      .catch(() => {})
    return () => { active = false }
  }, [productId])

  return result.id === productId ? result.product : null
}

export default useProductRecord
