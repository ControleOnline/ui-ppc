import { useCallback, useEffect, useRef, useState } from 'react'
import { AppState, Platform } from 'react-native'

import { useStore } from '@store'
import { resolvePrinterOptions, resolveConfiguredPrinterValue } from '@controleonline/ui-common/src/react/print/selection'
import { sendRawPrintJob, resolvePrinterWidthDots } from '@controleonline/ui-common/src/react/print/rawPrint'
import {
  describePrinterOption,
  getPrinterLabel,
  getPrinterOptionValue,
} from '@controleonline/ui-common/src/react/utils/printerDevices'
import {
  fetchPendingShipments,
  LABEL_DESTINATION_BROWSER,
  LABEL_LAYOUT_A4,
  LABEL_LAYOUT_THERMAL,
  LABEL_SELECTION_UNPRINTED,
  markShipmentPacked,
  requestShipmentLabels,
  scanShipmentCode,
} from './marketplaceShipmentsApi'
import { canPrintLabels, printLabelDocuments } from './labelPrint'
import { buildThermalLabelJobs } from './labelEscPos'
import {
  LABEL_PRINT_MODE_SERVER,
  createLabelRequestQueue,
  findPrinterOption,
  pickServerPrinter,
  labelRequestKey,
  resolveServerPrinter,
  resolveLabelPrintCapability,
  summarizeLabelPrint,
  LABEL_BACKGROUND_TIMEOUT_MS,
  LABEL_REPEAT_GUARD_MS,
  LABEL_TIMEOUT_ERROR,
  withLabelTimeout,
} from './labelPrintTarget'
import useKeyboardScanner from '../useKeyboardScanner'
import { normalizeScanCode } from '../orderConference'
import { toScanAlert } from './scanAlert'
import { findProductByCode, pendingProducts } from './productConference'
import { normalizeOrderIds } from './labelOrderIds'
import { isCompanyPrinterChangeAllowed } from './labelPrintSetting'
import { SUMMARY_STATUS_ERROR, SUMMARY_STATUS_LOADING, SUMMARY_STATUS_READY } from './shipmentCounter'

// The label count is read again every minute (ui-ppc#72): it used to load once, so the badge kept
// counting shipments that had already left until one of them was scanned.
export const SUMMARY_REFRESH_MS = 60000

const EMPTY_SUMMARY = { total: 0, unprinted: 0, waiting: {}, printDanfe: null, shipments: [], workedToday: null, deliveryToday: null }

const normalizeSummary = response => ({
  total: Number(response?.total || 0),
  unprinted: Number(response?.unprinted || 0),
  waiting: response?.waiting && typeof response.waiting === 'object' ? response.waiting : {},
  printDanfe: typeof response?.print_danfe === 'boolean' ? response.print_danfe : null,
  shipments: Array.isArray(response?.shipments) ? response.shipments : [],
  // Everything packed today, even what already left (ui-ppc#22); null with an API that does not send it.
  workedToday: Array.isArray(response?.worked_today) ? response.worked_today : null,
  // "Entregas de hoje" (ui-ppc#205); null with an API that does not send it.
  deliveryToday: Array.isArray(response?.delivery_today) ? response.delivery_today : null,
})

const countPacked = (summary, packingOrderId) =>
  summary.shipments.filter(
    shipment => shipment?.packed || Number(shipment?.order_id) === Number(packingOrderId),
  ).length

/**
 * Marketplace label flow of the conference display: the day's pending labels, printing them and
 * packing each shipment when its printed label is scanned. The next scan closes the previous one.
 * Codes that are not marketplace labels only show a warning, so the delivery flow is untouched.
 */
export const SCAN_ALERT_AUTO_DISMISS_MS = 15000
export const PACKING_AUTO_CLOSE_MS = 120000
// A shipment scanned again ("já separado antes") stays red for a few seconds or until the next scan.
export const REPEAT_SCAN_DISMISS_MS = 8000

// `scanEnabled` false: the screen routes the scans itself (the picking display, ui-ppc#85).
// `countEnabled`: the screen shows the pending count in its header (product conference, ui-ppc#72), so the
// summary is read even when this device does not print labels.
// `summaryRefreshMs` 0: no periodic read; the screen reloads the summary on realtime events (picking, ui-ppc#207).
const useMarketplaceShipments = ({ companyId, enabled, labelPrintEnabled = false, countEnabled = false, scanEnabled = true, packingAutoCloseMs = PACKING_AUTO_CLOSE_MS, summaryRefreshMs = SUMMARY_REFRESH_MS, onLabelPrintResult = null, onLabelPrintQueued = null, onPacked = null, onPackError = null }) => {
  const [summary, setSummary] = useState(EMPTY_SUMMARY)
  const [summaryStatus, setSummaryStatus] = useState(SUMMARY_STATUS_LOADING)
  const [printOptions, setPrintOptions] = useState({
    selection: LABEL_SELECTION_UNPRINTED,
    layout: LABEL_LAYOUT_A4,
    destination: LABEL_DESTINATION_BROWSER,
  })
  // Thermal printers of the company (IP, or plugged into a tablet by Bluetooth/USB): the printer
  // button of the panel chooses between the browser dialog and one of them (app-community#2164).
  const printStore = useStore('print')
  const printerStore = useStore('printer')
  const deviceStore = useStore('device')
  const deviceConfigStore = useStore('device_config')
  const configsStore = useStore('configs')
  const peopleStore = useStore('people')
  const printActions = printStore.actions
  const { items: companyPrinters = [] } = printerStore.getters
  const { items: companyDeviceConfigs = [] } = deviceConfigStore.getters
  const { item: currentDevice } = deviceStore.getters
  const { item: currentDeviceConfig } = deviceConfigStore.getters
  // Company configs as loaded by the app shell; the current company's own `configs` is the fallback.
  const { items: storedCompanyConfigs } = configsStore?.getters || {}
  const { currentCompany } = peopleStore?.getters || {}
  const [printPanelOpen, setPrintPanelOpen] = useState(false)
  const [printState, setPrintState] = useState({ loading: false, printed: 0, failed: 0, error: false })
  // Print queue of the modal (app-community#2349): a job sent shows up at once, then the list reloads from the API.
  const [queueSent, setQueueSent] = useState([])
  const [queueVersion, setQueueVersion] = useState(0)
  // A print event of this app (the device printed or received a job) reloads the queue at once.
  const printEventKey = `${printStore.getters?.reload ? 1 : 0}:${(printStore.getters?.items || []).length}:${(printStore.getters?.messages || []).length}`
  useEffect(() => { setQueueVersion(version => version + 1) }, [printEventKey])
  const [packing, setPacking] = useState(null)
  const [scanAlert, setScanAlert] = useState(null)
  const [checkedProductKeys, setCheckedProductKeys] = useState([])
  const packingRef = useRef(null)
  const checkedRef = useRef([])
  const scanQueueRef = useRef(Promise.resolve())
  // Callbacks of the screen, read at call time so `finishPacking` stays stable.
  const packedCallbacksRef = useRef({})
  packedCallbacksRef.current = { onPacked, onPackError }
  const labelQueueRef = useRef(null)
  if (!labelQueueRef.current) labelQueueRef.current = createLabelRequestQueue({ repeatGuardMs: LABEL_REPEAT_GUARD_MS })

  const active = Boolean(enabled && companyId)

  useEffect(() => {
    if (!active || !labelPrintEnabled) return
    printActions.ensurePrintDependenciesLoaded({ companyId }).catch(() => {})
  }, [active, companyId, labelPrintEnabled, printActions])

  const printerOptions = resolvePrinterOptions({
    printers: companyPrinters,
    companyDeviceConfigs,
    currentCompanyId: companyId,
  }).filter(printer => ['PRINT', 'PRINTER'].includes(String(printer?.type || '').toUpperCase()))
  const currentDeviceId = currentDevice?.id || currentDevice?.device
  const destinations = printerOptions.map(printer => ({
    key: getPrinterOptionValue(printer),
    label: `${getPrinterLabel(printer)} • ${
      describePrinterOption({ printer, deviceConfigs: companyDeviceConfigs, currentDeviceId }).label
    }`,
  }))

  const summaryWanted = labelPrintEnabled || countEnabled
  const reloadSummary = useCallback(async (refresh = false) => {
    // Without the print options nor the header count the display is only the conference: nothing to fetch.
    if (!companyId || !summaryWanted) return
    try {
      setSummary(normalizeSummary(await fetchPendingShipments(companyId, { refresh })))
      setSummaryStatus(SUMMARY_STATUS_READY)
    } catch {
      // The last summary is kept for the modal, but the header shows "—" and the retry notice (ui-ppc#72):
      // an old number never looks current. It used to fall back to an empty summary, i.e. a fake 0.
      setSummaryStatus(SUMMARY_STATUS_ERROR)
    }
  }, [companyId, summaryWanted])

  const retrySummary = useCallback(() => {
    setSummaryStatus(SUMMARY_STATUS_LOADING)
    void reloadSummary(true)
  }, [reloadSummary])

  // What is already stored shows up at once; the sync with Mercado Livre (slower) refreshes it next.
  useEffect(() => {
    if (!active) return undefined
    void reloadSummary(false).then(() => reloadSummary(true))
    if (!summaryRefreshMs) return undefined
    const interval = setInterval(() => {
      if (AppState.currentState !== 'background') void reloadSummary(false)
    }, summaryRefreshMs)
    return () => clearInterval(interval)
  }, [active, reloadSummary, summaryRefreshMs])

  const updatePacking = useCallback(next => {
    packingRef.current = next
    checkedRef.current = []
    setCheckedProductKeys([])
    setPacking(next)
  }, [])

  const finishPacking = useCallback(async () => {
    const current = packingRef.current
    if (!current?.order_id) return
    updatePacking(null)
    if (current.packed) return
    packedCallbacksRef.current.onPacked?.(current)
    try {
      await markShipmentPacked(companyId, current.order_id)
    } catch {
      // The shipment stays unpacked and shows up again on the next scan of its label.
      packedCallbacksRef.current.onPackError?.(current)
    }
  }, [companyId, updatePacking])

  // A shipment already resolved by the API becomes the open one; the previous one is packed first.
  const openShipment = useCallback(async result => {
    if (Number(packingRef.current?.order_id) !== Number(result.order_id)) {
      await finishPacking()
    }
    updatePacking(result)
    void reloadSummary(false)
  }, [finishPacking, reloadSummary, updatePacking])

  /**
   * Picking display (ui-ppc#85): a code that is not a product is tried as a shipment label.
   * Resolves true when it was handled (shipment opened or a label warning shown), false when it is
   * not a marketplace label at all, so the caller can show its own "unknown code" screen.
   */
  const scanLabel = useCallback(async (code, { closeOnRescan = false } = {}) => {
    let result = null
    try {
      result = await scanShipmentCode(companyId, code)
    } catch {
      result = null
    }
    if (result?.found) {
      setScanAlert(null)
      const open = packingRef.current
      if (closeOnRescan && open && !open.packed && Number(open.order_id) === Number(result.order_id)) {
        // The same label again closes the package.
        await finishPacking()
        void reloadSummary(false)
        return true
      }
      await openShipment(result)
      return true
    }
    if (result && result.reason && result.reason !== 'unknown_code') {
      setScanAlert(toScanAlert(code, result))
      return true
    }
    return false
  }, [companyId, finishPacking, openShipment, reloadSummary])

  const processScan = useCallback(async code => {
    setScanAlert(null)

    // A product of the open shipment (GTIN or SKU) leaves the list; the last one closes the shipment.
    const current = packingRef.current
    if (current && !current.packed) {
      const remaining = pendingProducts(current, checkedRef.current)
      const product = findProductByCode(remaining, code)
      if (product) {
        checkedRef.current = [...checkedRef.current, product.key]
        setCheckedProductKeys(checkedRef.current)
        if (remaining.length === 1) {
          await finishPacking()
          void reloadSummary(false)
        }
        return
      }
    }

    let result = null
    try {
      result = await scanShipmentCode(companyId, code)
    } catch {
      result = null
    }

    if (!result?.found) {
      setScanAlert(toScanAlert(code, result))
      return
    }

    await openShipment(result)
  }, [companyId, finishPacking, openShipment, reloadSummary])

  // The conference display runs on a TV with a Bluetooth scanner and nobody touches the screen
  // (ui-ppc#35): warnings go away by themselves and an open check is closed (packed, as the next
  // scan would do) after a while without scans.
  useEffect(() => {
    if (!scanAlert) return undefined
    const timeout = setTimeout(() => setScanAlert(null), SCAN_ALERT_AUTO_DISMISS_MS)
    return () => clearTimeout(timeout)
  }, [scanAlert])

  useEffect(() => {
    if (!packing?.order_id) return undefined
    if (packing.packed) {
      // Already packed before: nothing to save, the red warning just goes away.
      const timeout = setTimeout(() => {
        if (packingRef.current === packing) updatePacking(null)
      }, REPEAT_SCAN_DISMISS_MS)
      return () => clearTimeout(timeout)
    }
    const timeout = setTimeout(() => {
      void finishPacking().then(() => reloadSummary(false))
    }, packingAutoCloseMs)
    return () => clearTimeout(timeout)
  }, [finishPacking, packing, packingAutoCloseMs, reloadSummary, updatePacking])

  // Picking display: a product of the open shipment is packing, any other code stays with the picking.
  const matchesOpenProduct = useCallback(code => {
    const current = packingRef.current
    if (!current || current.packed) return false
    return Boolean(findProductByCode(pendingProducts(current, checkedRef.current), normalizeScanCode(code)))
  }, [])

  // Scans are chained so a fast second scan never packs the wrong shipment.
  const handleScan = useCallback(code => {
    if (!active || !code) return
    scanQueueRef.current = scanQueueRef.current
      .then(() => processScan(code))
      .catch(() => {})
  }, [active, processScan])

  useKeyboardScanner(handleScan, { enabled: active && scanEnabled, ignoreEditableTargets: true })

  // Undo of the picking display: the shipment is dropped without being marked as packed.
  const cancelPacking = useCallback(() => {
    updatePacking(null)
    void reloadSummary(false)
  }, [reloadSummary, updatePacking])

  const closePacking = useCallback(async () => {
    await finishPacking()
    void reloadSummary(false)
  }, [finishPacking, reloadSummary])

  // The printer fixed for this device (device config `printer`) is the default destination, so
  // one tap prints without opening the panel (ui-ppc#84). Applied once, the panel can change it.
  const defaultPrinterAppliedRef = useRef(false)
  const configuredPrinterValue = resolveConfiguredPrinterValue(currentDeviceConfig)
  // Changing the printer is a company rule set in the Manager (ui-ppc#114), off by default.
  const companyConfigs = storedCompanyConfigs && Object.keys(storedCompanyConfigs).length > 0
    ? storedCompanyConfigs
    : currentCompany?.configs
  const printerChangeAllowed = isCompanyPrinterChangeAllowed(companyConfigs)
  // The device config keeps the printer device id; the options use their config IRI (ui-ppc#144).
  const devicePrinter = findPrinterOption({ printerOptions, value: configuredPrinterValue, getValue: getPrinterOptionValue })
  const devicePrinterValue = devicePrinter ? getPrinterOptionValue(devicePrinter) : ''
  // Web prints through the browser; the app has no pdf.js, so with a fixed printer the API rasterizes
  // the labels and queues them for it (ui-ppc#91).
  const printCapability = resolveLabelPrintCapability({
    platform: Platform.OS,
    webPrint: canPrintLabels(),
    configuredPrinter: configuredPrinterValue,
  })
  useEffect(() => {
    if (defaultPrinterAppliedRef.current || !devicePrinterValue) return
    defaultPrinterAppliedRef.current = true
    setPrintOptions(options => ({ ...options, destination: devicePrinterValue, layout: LABEL_LAYOUT_THERMAL }))
  }, [devicePrinterValue])

  // `orderIds`: only the labels of those shipments, printed again even if already printed.
  const runLabelPrint = useCallback(async (orderIds = null) => {
    if (!companyId || printState.loading) return
    setPrintState({ loading: true, printed: 0, failed: 0, error: false })
    let printedOk = false
    let outcome = { printed: 0, failed: 0, pages: 0, ok: false }
    try {
      if (printCapability.mode === LABEL_PRINT_MODE_SERVER) {
        const serverPrinter = resolveServerPrinter({
          printerOptions,
          selectedValue: printOptions.destination,
          configuredValue: configuredPrinterValue,
          getValue: getPrinterOptionValue,
        })
        if (!serverPrinter) throw new Error('printer_not_found')
        // Background (ui-ppc#162): the API builds every label before answering, which took long enough to look
        // frozen. The screen is released at once ("enviada para a fila") and the result arrives as a toast.
        setPrintState({ loading: false, printed: 0, failed: 0, error: false })
        setPrintPanelOpen(false)
        // One request at a time; the same labels tapped again while on their way (or just sent) are not asked
        // twice (ui-ppc#166, ui-ppc#22). The time limit counts from when the request starts, not while it waits.
        const queued = labelQueueRef.current.run(labelRequestKey(orderIds), () => withLabelTimeout(
          requestShipmentLabels(companyId, { ...printOptions, orderIds, printer: serverPrinter }),
          LABEL_BACKGROUND_TIMEOUT_MS,
        ))
        // A repeated tap is dropped before anything is announced: one tap, one request, one message.
        if (!queued) return true
        onLabelPrintQueued?.({ printer: getPrinterLabel(serverPrinter) })
        // The queue of the modal shows the job at once; the answer carries the pending spool (api-platform-integration#594).
        const sentAt = new Date().toISOString()
        setQueueSent(current => [...current, { id: `sent-${sentAt}`, registerDate: sentAt, sending: true }])
        queued
          .then(answer => {
            const spool = Number(answer?.spool) || null
            setQueueSent(current => current
              .filter(job => job.registerDate !== sentAt)
              .concat(spool ? [{ id: spool, registerDate: sentAt, status: 'pending', confirmedAt: Date.now() }] : []))
            setQueueVersion(version => version + 1)
            return answer
          }, error => {
            setQueueSent(current => current.filter(job => job.registerDate !== sentAt))
            setQueueVersion(version => version + 1)
            throw error
          })
          .then(answer => {
            const result = summarizeLabelPrint(answer)
            setPrintState({ loading: false, printed: result.printed, failed: result.failed, error: !result.ok && !result.empty })
            onLabelPrintResult?.(result)
          })
          .catch(error => {
            setPrintState({ loading: false, printed: 0, failed: 0, error: true })
            onLabelPrintResult?.({ printed: 0, failed: 0, pages: 0, ok: false, timeout: error?.message === LABEL_TIMEOUT_ERROR })
          })
          .finally(() => { void reloadSummary(false) })
        return true
      }
      const response = await requestShipmentLabels(companyId, { ...printOptions, orderIds })
      const printer = printerOptions.find(option => getPrinterOptionValue(option) === printOptions.destination)
      let pages
      if (printer) {
        // One ESC/POS job per label: stays local when the printer is plugged into this device,
        // otherwise goes to the tablet that owns it through the spool and the WebSocket.
        const jobs = await buildThermalLabelJobs(response?.documents, { widthDots: resolvePrinterWidthDots(printer) })
        for (const bytes of jobs) {
          await sendRawPrintJob({
            printActions,
            printer,
            bytes,
            companyId,
            currentDeviceId,
          })
        }
        pages = jobs.length
      } else {
        pages = await printLabelDocuments(response?.documents, printOptions.layout)
      }
      setPrintState({
        loading: false,
        printed: Array.isArray(response?.printed) ? response.printed.length : 0,
        failed: Array.isArray(response?.failed) ? response.failed.length : 0,
        error: pages === 0,
      })
      printedOk = pages > 0
      outcome = { printed: outcome.printed, failed: outcome.failed, pages, ok: printedOk }
    } catch (error) {
      setPrintState({ loading: false, printed: 0, failed: 0, error: true })
      outcome = { ...outcome, timeout: error?.message === LABEL_TIMEOUT_ERROR }
    }
    void reloadSummary(false)
    onLabelPrintResult?.(outcome)
    return printedOk
  }, [companyId, configuredPrinterValue, currentDeviceId, onLabelPrintQueued, onLabelPrintResult, printActions, printCapability.mode, printOptions, printState.loading, printerOptions, reloadSummary])

  const printLabels = useCallback(() => runLabelPrint(null), [runLabelPrint])
  const printOrderLabels = useCallback(orderIds => {
    const ids = normalizeOrderIds(orderIds)
    return ids.length ? runLabelPrint(ids) : undefined
  }, [runLabelPrint])

  return {
    // Also shown when nothing prints yet but sales wait for their label, so the reason is visible.
    // Print enabled for this display and a printer path exists: the top button stays even with nothing to print (ui-ppc#109).
    // Without a printer path the button and the modal still open, with the "sem impressora" warning (ui-ppc#114).
    printEnabled: active && labelPrintEnabled,
    // The printer button is disabled only while the first count loads ("Atualizando…", ui-ppc#72).
    printButtonLoading: active && labelPrintEnabled && summaryStatus === SUMMARY_STATUS_LOADING,
    canPrint: active && labelPrintEnabled && (!printCapability.canPrint || summary.total > 0 || Object.values(summary.waiting).some(Number) || printPanelOpen),
    noPrinter: active && labelPrintEnabled && !printCapability.canPrint,
    printerChangeAllowed,
    devicePrinterLabel: devicePrinter ? getPrinterLabel(devicePrinter) : '',
    // Same printer the labels go to (chosen in the modal, else the fixed one), so the queue shows what was sent.
    queuePrinterDevice: String(
      pickServerPrinter({ printerOptions, selectedValue: printOptions.destination, configuredValue: configuredPrinterValue, getValue: getPrinterOptionValue })?.device
        || devicePrinter?.device || '',
    ).trim(),
    queueSent,
    queueVersion,
    summary,
    summaryStatus,
    retrySummary,
    reloadSummary,
    packedCount: countPacked(summary, packing?.order_id),
    printPanelOpen,
    openPrintPanel: () => {
      setPrintState({ loading: false, printed: 0, failed: 0, error: false })
      setPrintPanelOpen(true)
      // The modal shows the same count the print uses, synced with Mercado Livre (ui-ppc#72).
      void reloadSummary(true)
    },
    closePrintPanel: () => setPrintPanelOpen(false),
    printOptions,
    destinations,
    setPrintOptions,
    printState,
    printLabels,
    printOrderLabels,
    // Per-product label button (picking display): needs label printing on, not a pending summary.
    canPrintOrderLabels: active && labelPrintEnabled && printCapability.canPrint,
    labelPrintLoading: printState.loading,
    scanLabel,
    matchesOpenProduct,
    packing,
    checkedProductKeys,
    closePacking,
    cancelPacking,
    scanAlert,
    dismissScanAlert: () => setScanAlert(null),
    // Camera reading in the app goes through the same flow as the USB scanner.
    canScan: active,
    scanCode: code => handleScan(normalizeScanCode(code)),
  }
}

export default useMarketplaceShipments
