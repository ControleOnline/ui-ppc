import { useEffect, useState } from 'react'

import { scanAssistantCode } from '../../../components/assistant/assistantApi'
import { productAssistantCode } from '../../../components/assistant/assistantRules'
import { DISPLAY_ASSISTANT_APP } from '../../../components/assistant/DisplayProductAssistant'
import { summarizePickingStock } from './pickingStock'

/**
 * Stock of the product open on the picking screen (ui-ppc#147). `state`: idle | loading | ready | error.
 * Read once per product; a newer product always wins over an older answer.
 */
const usePickingStock = ({ companyId, group }) => {
  const code = group ? productAssistantCode(group) : ''
  const [result, setResult] = useState({ state: 'idle', code: '', stock: null })

  useEffect(() => {
    if (!companyId || !code) {
      setResult({ state: 'idle', code: '', stock: null })
      return undefined
    }
    let active = true
    setResult({ state: 'loading', code, stock: null })
    scanAssistantCode(companyId, code, DISPLAY_ASSISTANT_APP)
      .then(data => {
        if (!active) return
        const stock = summarizePickingStock(data)
        setResult({ state: stock ? 'ready' : 'error', code, stock })
      })
      .catch(() => {
        if (active) setResult({ state: 'error', code, stock: null })
      })
    return () => { active = false }
  }, [code, companyId])

  return result
}

export default usePickingStock
