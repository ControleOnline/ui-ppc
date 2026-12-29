import { useCallback, useEffect, useRef, useState } from 'react'

import useKeyboardScanner from '../orders/useKeyboardScanner'
import { normalizeScanCode } from '../orders/orderConference'
import {
  fetchPickingBoard,
  learnPickingBarcode,
  newIdempotencyKey,
  recordPicked,
  scanPickingCode,
} from './pickingApi'
import { looksLikeCode, normalizeBoard, parseQuantity } from './pickingRules'
import { createBoardPoller } from './pickingPolling'
import { pt } from './pickingTexts'

export const BOARD_REFRESH_MS = 30000
export const ALERT_AUTO_CLOSE_MS = 15000
export const ALREADY_PICKED_AUTO_CLOSE_MS = 6000
export const TOAST_MS = 3000

const EMPTY_BOARD = { groups: [], totals: { pendingGroups: 0, pendingUnits: 0, pickedGroups: 0, shipments: 0 } }

/**
 * State of the picking display, ui-ppc#41: the list, the scanned product, the quantity typed and the
 * warnings. Screens: 'list' | 'product' | 'choose' | 'notFound'. The scanner works without focus (the
 * window listener); inside the quantity field a typed burst of 8+ digits counts as a scan as well.
 */
// interceptScan(code) → true when the code belongs to the open shipment (packing); resolveUnknown(code)
// → Promise<true> when a code that is not a product was a Mercado Livre label (ui-ppc#85).
// onScanResult(outcome): 'found' | 'notFound' | 'error' for the scan beep (ui-ppc#94).
// Scan order (ui-ppc#115, Kim 24/12): the API looks the code up in the product catalogue first. A product
// with something to pick opens the quantity box (or, with `scanPicksAll`, records everything left); a
// product with nothing to pick opens the lookup screen ('consult'); a code that is no product is tried as
// a label (packing); only a code that is neither shows "Código não reconhecido" ('notFound').
const usePicking = ({ companyId, deviceId, displayId, interceptScan = null, resolveUnknown = null, onScanResult = null, scanPicksAll = false, isBackground = null }) => {
  const [board, setBoard] = useState(EMPTY_BOARD)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [screen, setScreen] = useState('list')
  const [current, setCurrent] = useState(null)
  const [choices, setChoices] = useState([])
  const [notFound, setNotFound] = useState(null)
  const [quantity, setQuantity] = useState('')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState(null)
  // Manual search (magnifier in the header, ui-ppc#71): `code` is the unknown barcode it can be linked to.
  const [search, setSearch] = useState(null)
  const timerRef = useRef(null)
  const toastRef = useRef(null)
  const queueRef = useRef(Promise.resolve())
  // handleScan is declared before savePicked; the ref lets a scan record the whole quantity (scanPicksAll).
  const savePickedRef = useRef(null)

  // The display arrives after the company: the poll reads the latest ids when it fires (ui-ppc#91), it
  // used to keep the first render's `displayId` and ask for `display_id=` empty every 30 s.
  const boardArgsRef = useRef({ companyId, displayId })
  boardArgsRef.current = { companyId, displayId }

  const loadBoard = useCallback(async (boardCompanyId, boardDisplayId) => {
    try {
      setBoard(normalizeBoard(await fetchPickingBoard(boardCompanyId, boardDisplayId)))
      setLoadError(false)
    } catch {
      setLoadError(true)
    } finally {
      setLoading(false)
    }
  }, [])

  const reload = useCallback(() => loadBoard(boardArgsRef.current.companyId, boardArgsRef.current.displayId), [loadBoard])

  useEffect(() => {
    if (!companyId) return undefined
    void loadBoard(companyId, displayId)
    const poller = createBoardPoller({ getArgs: () => (isBackground?.() ? null : boardArgsRef.current), load: loadBoard, intervalMs: BOARD_REFRESH_MS })
    return poller.stop
  }, [companyId, displayId, loadBoard])

  const clearTimer = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = null
  }, [])

  const backToList = useCallback(() => {
    clearTimer()
    setScreen('list')
    setCurrent(null)
    setChoices([])
    setNotFound(null)
    setQuantity('')
  }, [clearTimer])

  const autoClose = useCallback(delay => {
    clearTimer()
    timerRef.current = setTimeout(backToList, delay)
  }, [backToList, clearTimer])

  useEffect(() => () => {
    clearTimer()
    if (toastRef.current) clearTimeout(toastRef.current)
  }, [clearTimer])

  const toast = useCallback((text, tone = 'success') => {
    setMessage({ text, tone })
    if (toastRef.current) clearTimeout(toastRef.current)
    toastRef.current = setTimeout(() => setMessage(null), TOAST_MS)
  }, [])

  const openGroup = useCallback(group => {
    clearTimer()
    setCurrent(group)
    setChoices([])
    setNotFound(null)
    setQuantity('')
    setScreen('product')
    // A finished product only shows "already picked" and goes back by itself.
    if (group?.complete) autoClose(ALREADY_PICKED_AUTO_CLOSE_MS)
  }, [autoClose, clearTimer])

  const handleScan = useCallback(rawCode => {
    const code = normalizeScanCode(rawCode)
    if (!code || !companyId) return
    // Product of the shipment being packed: that is packing, not picking.
    if (interceptScan && interceptScan(code)) {
      onScanResult?.('found')
      return
    }
    queueRef.current = queueRef.current.then(async () => {
      try {
        const result = await scanPickingCode(companyId, code, displayId)
        if (result?.found && result.group) {
          onScanResult?.('found')
          if (scanPicksAll && !result.group.complete && Number(result.group.remaining || 0) > 0) {
            await savePickedRef.current?.(Number(result.group.remaining), result.group)
          } else {
            openGroup(result.group)
          }
        } else if (result?.found && Array.isArray(result.choices) && result.choices.length) {
          onScanResult?.('found')
          clearTimer()
          setChoices(result.choices)
          setScreen('choose')
        } else if (result?.reason === 'unknown_code' && resolveUnknown && await resolveUnknown(code)) {
          // A shipment label: the packing view takes over, the picking screens close.
          onScanResult?.('found')
          backToList()
        } else if (result?.reason === 'not_in_list' && result.product) {
          // A known product with nothing to pick: lookup only (photo, price, stock), nothing is recorded.
          onScanResult?.('found')
          clearTimer()
          setNotFound({ code, reason: 'not_in_list', product: result.product })
          setScreen('consult')
          autoClose(ALERT_AUTO_CLOSE_MS)
        } else {
          onScanResult?.('notFound')
          clearTimer()
          setNotFound({ code, reason: result?.reason || 'unknown_code', product: result?.product || null })
          setScreen('notFound')
          autoClose(ALERT_AUTO_CLOSE_MS)
        }
      } catch {
        onScanResult?.('error')
        toast(pt('saveError'), 'danger')
      }
    })
  }, [autoClose, backToList, clearTimer, companyId, interceptScan, onScanResult, openGroup, resolveUnknown, scanPicksAll, toast])

  // The window listener ignores keys typed in a field: the quantity and search fields handle Enter.
  useKeyboardScanner(handleScan, { enabled: Boolean(companyId), ignoreEditableTargets: true })

  const savePicked = useCallback(async (amount, target = current) => {
    if (!target || saving) return
    setSaving(true)
    try {
      const result = await recordPicked(companyId, {
        key: target.key,
        quantity: amount,
        idempotencyKey: newIdempotencyKey(),
        device: deviceId ? String(deviceId) : undefined,
        displayId,
      })
      const group = result?.group || target
      toast(group.complete
        ? `${group.name} — ${pt('completeToast')}`
        : `${group.name}: ${group.picked} ${pt('of')} ${group.total} ${pt('pickedToast')}`)
      backToList()
      reload()
    } catch {
      toast(pt('saveError'), 'danger')
    } finally {
      setSaving(false)
    }
  }, [backToList, companyId, current, deviceId, reload, saving, toast])
  savePickedRef.current = savePicked

  /** Enter in the quantity field: a scanned code opens another product, a number is saved. */
  const submitQuantity = useCallback(value => {
    const text = String(value ?? quantity)
    if (looksLikeCode(text)) {
      setQuantity('')
      handleScan(text)
      return
    }
    const amount = parseQuantity(text, Number(current?.remaining || 0))
    if (amount === null) {
      toast(pt('invalidQuantity'), 'danger')
      return
    }
    savePicked(amount)
  }, [current?.remaining, handleScan, quantity, savePicked, toast])

  /**
   * Manual pick (a product without a barcode): one press = one unit of that product, saved through the
   * same call and with the same beep/toast as the quantity typed after a successful scan.
   */
  const pickOne = useCallback(group => {
    if (!group || saving || Number(group.remaining || 0) <= 0) return
    onScanResult?.('found')
    savePicked(1, group)
  }, [onScanResult, savePicked, saving])

  const pickAll = useCallback(() => {
    const remaining = Number(current?.remaining || 0)
    if (remaining > 0) savePicked(remaining)
  }, [current?.remaining, savePicked])

  const undoOne = useCallback(() => {
    if (Number(current?.picked || 0) > 0) savePicked(-1)
  }, [current?.picked, savePicked])

  /** Magnifier: opens the search; right after an unknown barcode the product chosen learns that code. */
  const openSearch = useCallback(() => {
    clearTimer()
    setSearch({ code: notFound?.reason === 'unknown_code' && /^\d{8,14}$/.test(notFound?.code || '') ? notFound.code : null })
  }, [clearTimer, notFound])

  const closeSearch = useCallback(() => setSearch(null), [])

  /** From the search: opens a product and, after an unknown barcode, remembers the code for it. */
  const linkAndOpen = useCallback(async group => {
    const code = search?.code
    setSearch(null)
    if (code) {
      try {
        const result = await learnPickingBarcode(companyId, { key: group.key, code, displayId })
        openGroup(result?.group || group)
        reload()
        return
      } catch {
        // Opening the product still helps; the code can be linked on the next scan.
      }
    }
    openGroup(group)
  }, [companyId, displayId, openGroup, reload, search])

  return {
    board,
    loading,
    loadError,
    screen,
    current,
    choices,
    notFound,
    quantity,
    setQuantity,
    saving,
    message,
    toast,
    openGroup,
    reload,
    backToList,
    handleScan,
    submitQuantity,
    pickAll,
    pickOne,
    undoOne,
    linkAndOpen,
    search,
    openSearch,
    closeSearch,
    holdAutoClose: clearTimer,
  }
}

export default usePicking
