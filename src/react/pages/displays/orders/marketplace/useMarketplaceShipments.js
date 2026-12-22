import { useCallback, useEffect, useRef, useState } from 'react'

import { useStore } from '@store'
import { resolvePrinterOptions } from '@controleonline/ui-common/src/react/print/selection'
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
  LABEL_SELECTION_UNPRINTED,
  markShipmentPacked,
  requestShipmentLabels,
  scanShipmentCode,
} from './marketplaceShipmentsApi'
import { canPrintLabels, printLabelDocuments } from './labelPrint'
import { buildThermalLabelJobs } from './labelEscPos'
import useKeyboardScanner from '../useKeyboardScanner'
import { normalizeScanCode } from '../orderConference'
import { toScanAlert } from './scanAlert'
import { findProductByCode, pendingProducts } from './productConference'

const EMPTY_SUMMARY = { total: 0, unprinted: 0, waiting: {}, printDanfe: null, shipments: [] }

const normalizeSummary = response => ({
  total: Number(response?.total || 0),
  unprinted: Number(response?.unprinted || 0),
  waiting: response?.waiting && typeof response.waiting === 'object' ? response.waiting : {},
  printDanfe: typeof response?.print_danfe === 'boolean' ? response.print_danfe : null,
  shipments: Array.isArray(response?.shipments) ? response.shipments : [],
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

const useMarketplaceShipments = ({ companyId, enabled, labelPrintEnabled = false }) => {
  const [summary, setSummary] = useState(EMPTY_SUMMARY)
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
  const printActions = printStore.actions
  const { items: companyPrinters = [] } = printerStore.getters
  const { items: companyDeviceConfigs = [] } = deviceConfigStore.getters
  const { item: currentDevice } = deviceStore.getters
  const [printPanelOpen, setPrintPanelOpen] = useState(false)
  const [printState, setPrintState] = useState({ loading: false, printed: 0, failed: 0, error: false })
  const [packing, setPacking] = useState(null)
  const [scanAlert, setScanAlert] = useState(null)
  const [checkedProductKeys, setCheckedProductKeys] = useState([])
  const packingRef = useRef(null)
  const checkedRef = useRef([])
  const scanQueueRef = useRef(Promise.resolve())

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

  const reloadSummary = useCallback(async (refresh = false) => {
    // Without the print options the display is only the conference: no label summary to fetch.
    if (!companyId || !labelPrintEnabled) return
    try {
      setSummary(normalizeSummary(await fetchPendingShipments(companyId, { refresh })))
    } catch {
      setSummary(EMPTY_SUMMARY)
    }
  }, [companyId, labelPrintEnabled])

  // What is already stored shows up at once; the sync with Mercado Livre (slower) refreshes it next.
  useEffect(() => {
    if (!active) return
    void reloadSummary(false).then(() => reloadSummary(true))
  }, [active, reloadSummary])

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
    try {
      await markShipmentPacked(companyId, current.order_id)
    } catch {
      // The shipment stays unpacked and shows up again on the next scan of its label.
    }
  }, [companyId, updatePacking])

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

    if (Number(packingRef.current?.order_id) !== Number(result.order_id)) {
      await finishPacking()
    }
    updatePacking(result)
    void reloadSummary(false)
  }, [companyId, finishPacking, reloadSummary, updatePacking])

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
    }, PACKING_AUTO_CLOSE_MS)
    return () => clearTimeout(timeout)
  }, [finishPacking, packing, reloadSummary, updatePacking])

  // Scans are chained so a fast second scan never packs the wrong shipment.
  const handleScan = useCallback(code => {
    if (!active || !code) return
    scanQueueRef.current = scanQueueRef.current
      .then(() => processScan(code))
      .catch(() => {})
  }, [active, processScan])

  useKeyboardScanner(handleScan, { enabled: active, ignoreEditableTargets: true })

  const closePacking = useCallback(async () => {
    await finishPacking()
    void reloadSummary(false)
  }, [finishPacking, reloadSummary])

  const printLabels = useCallback(async () => {
    if (!companyId || printState.loading) return
    setPrintState({ loading: true, printed: 0, failed: 0, error: false })
    try {
      const response = await requestShipmentLabels(companyId, printOptions)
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
    } catch {
      setPrintState({ loading: false, printed: 0, failed: 0, error: true })
    }
    void reloadSummary(false)
  }, [companyId, currentDeviceId, printActions, printOptions, printState.loading, printerOptions, reloadSummary])

  return {
    // Also shown when nothing prints yet but sales wait for their label, so the reason is visible.
    canPrint: active && labelPrintEnabled && canPrintLabels() && (summary.total > 0 || Object.values(summary.waiting).some(Number)),
    summary,
    packedCount: countPacked(summary, packing?.order_id),
    printPanelOpen,
    openPrintPanel: () => {
      setPrintState({ loading: false, printed: 0, failed: 0, error: false })
      setPrintPanelOpen(true)
    },
    closePrintPanel: () => setPrintPanelOpen(false),
    printOptions,
    destinations,
    setPrintOptions,
    printState,
    printLabels,
    packing,
    checkedProductKeys,
    closePacking,
    scanAlert,
    dismissScanAlert: () => setScanAlert(null),
    // Camera reading in the app goes through the same flow as the USB scanner.
    canScan: active,
    scanCode: code => handleScan(normalizeScanCode(code)),
  }
}

export default useMarketplaceShipments
