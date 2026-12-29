import { useCallback, useState } from 'react'

import { recheckPicking } from './pickingApi'
import { recheckErrorText } from './pickingRecheck'
import { pt } from './pickingTexts'

/** "Reconferir": the tap only asks; the API is called after the confirmation. */
const usePickingRecheck = ({ companyId, deviceId, displayId, toast, onDone }) => {
  const [target, setTarget] = useState(null)
  const [saving, setSaving] = useState(false)

  const cancel = useCallback(() => setTarget(null), [])

  const confirm = useCallback(async () => {
    if (!target || saving) return
    setSaving(true)
    try {
      const result = await recheckPicking(companyId, {
        orderId: target.orderId,
        key: target.key,
        device: deviceId ? String(deviceId) : undefined,
        displayId,
      })
      await onDone(result)
      toast(`${target.name} — ${pt('recheckDone')}`)
    } catch (error) {
      toast(pt(recheckErrorText(error)), 'danger')
    } finally {
      setSaving(false)
      setTarget(null)
    }
  }, [companyId, deviceId, displayId, onDone, saving, target, toast])

  return { target, saving, ask: setTarget, cancel, confirm }
}

export default usePickingRecheck
