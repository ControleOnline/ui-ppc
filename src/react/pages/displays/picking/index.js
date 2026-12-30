import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AppState, Pressable, Text, View, useWindowDimensions } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useStore } from '@store'

import { useDisplayTheme } from '@controleonline/ui-ppc/src/react/theme/displayTheme'
import useProductCoverUrls, { normalizeProductId } from '../orders/marketplace/useProductCoverUrls'
import createStyles from './index.styles'
import usePicking from './usePicking'
import HiddenScannerInput from '../orders/HiddenScannerInput'
import { formatQuantity, removeShipmentsFromBoard } from './pickingRules'
import { addPacked, packedFromScan, packedPackages } from './pickingLists'
import { pt } from './pickingTexts'
import CameraScanButton from '../../../components/scanner/CameraScanButton'
import HeaderIconButton from '../../../components/HeaderIconButton'
import EmbeddedCameraScanner from '../../../components/scanner/EmbeddedCameraScanner'
import { cameraFacingForDeviceConfig } from '../../../components/scanner/embeddedCameraScan'
import useMarketplaceShipments from '../orders/marketplace/useMarketplaceShipments'
import { MarketplacePrintPanel } from '../orders/marketplace/MarketplaceShipmentsPanels'
import { MarketplaceLabelPrintButton } from '../orders/marketplace/MarketplaceLabelPrintPanel'
import ProductConferenceStage from '../orders/marketplace/ProductConferenceStage'
import { isDisplayLabelPrintEnabled, isDisplayPackingItemScanEnabled, isDisplayPickingRecheckAllowed, isDisplayPickingScanPicksAll } from '../orders/marketplace/labelPrintSetting'
import DisplayConferenceAutoPrintDispatcher from '../orders/DisplayConferenceAutoPrintDispatcher'
import { AUTO_PRINT_FILTER_FLEX } from '../orders/conferenceAutoPrint'
import { isDisplayAutoPrintEnabled } from '../products/autoPrint'
import usePickingAutoPrint from './usePickingAutoPrint'
import usePickingDelivery from './usePickingDelivery'
import usePickingRealtimeReload from './usePickingRealtimeReload'
import { decideScanSound, isScanSoundEnabled } from './scanSound'
import { playScanSound } from './scanSoundPlayer'
import ListScreen from './components/PickingListScreen'
import ProductScreen, { ChooseScreen } from './components/PickingProductScreen'
import ConsultScreen, { NotFoundScreen } from './components/PickingConsultScreen'
import SearchModal from './components/PickingSearchModal'
import PackageView from './components/PickingPackageView'
import DetailModal from './components/PickingDetailModal'
import { itemDetail } from './pickingDetail'
import RecheckConfirm from './components/PickingRecheckConfirm'
import usePickingRecheck from './usePickingRecheck'
import RecheckPicker from './components/PickingRecheckPicker'
import { recheckChoices, recheckTargetOfSelection, withoutRechecked } from './pickingRecheck'
import { SUMMARY_STATUS_READY } from '../orders/marketplace/shipmentCounter'
import DisplayProductAssistant from '../../../components/assistant/DisplayProductAssistant'
import { displayAssistantCode } from '../../../components/assistant/assistantRules'

/**
 * Picking (separação) display, ui-ppc#41: before packing, the operator picks every product of the
 * pending marketplace shipments, grouped by product + variation. Scan → product screen → type how many
 * → back to the list. Prototype: https://claude.ai/artifact/BfhLM1SogYN5wav5AN5cWY
 * Screens live in ./components (split for the 500-line limit, ui-ppc#116).
 */

// Time to undo a label scan before the shipment is marked as packed.
const PACKED_UNDO_MS = 6000
// No board polling while the app is in background.
const isAppInBackground = () => AppState.currentState === 'background'

const PickingDisplay = ({ display }) => {
  const { ppcColors, currentCompany } = useDisplayTheme()
  const styles = useMemo(() => createStyles(ppcColors), [ppcColors])
  const deviceStore = useStore('device')
  const currentDevice = deviceStore?.getters?.item
  const { item: currentDeviceConfig } = useStore('device_config').getters
  // Shipping labels (ui-ppc#84) and packing (ui-ppc#85): product code = picking, label = packing.
  // The scans are routed here, so the hook's own keyboard listener stays off.
  // Item scan off (default): the label packs the shipment at once (a few seconds to undo) and its
  // units leave the list; on: the package closes after every item is scanned.
  const itemScan = isDisplayPackingItemScanEnabled(currentDeviceConfig)
  // Result of a label print (all or one line) shows as the same toast as the picking messages (ui-ppc#91).
  const labelResultRef = useRef(null)
  const onLabelPrintResult = useCallback(result => labelResultRef.current?.(result), [])
  // Printing runs in background (ui-ppc#162): say at once where the labels went.
  const queuedRef = useRef(null)
  const onLabelPrintQueued = useCallback(info => queuedRef.current?.(info), [])
  // Packages of the label scans of this session: they are on "Embalados" before the API answers.
  const [localPacked, setLocalPacked] = useState([])
  const onPacked = useCallback(packing => setLocalPacked(current => addPacked(current, packedFromScan(packing))), [])
  const packErrorRef = useRef(null)
  const onPackError = useCallback(packing => {
    const failed = packedFromScan(packing)?.key
    setLocalPacked(current => current.filter(entry => entry.key !== failed))
    packErrorRef.current?.()
  }, [])
  const shipments = useMarketplaceShipments({
    companyId: currentCompany?.id,
    enabled: true,
    onLabelPrintResult,
    onLabelPrintQueued,
    labelPrintEnabled: isDisplayLabelPrintEnabled(currentDeviceConfig),
    // "Embalados" comes from the pending summary, also on a device that does not print labels.
    countEnabled: true,
    onPacked,
    onPackError,
    scanEnabled: false,
    // The summary follows the realtime events too (usePickingRealtimeReload), no 60 s read here.
    summaryRefreshMs: 0,
    ...(itemScan ? {} : { packingAutoCloseMs: PACKED_UNDO_MS }),
  })
  const interceptScan = useCallback(code => {
    if (!itemScan || !shipments.matchesOpenProduct(code)) return false
    shipments.scanCode(code)
    return true
  }, [itemScan, shipments.matchesOpenProduct, shipments.scanCode])
  const resolveLabel = useCallback(
    code => shipments.scanLabel(code, { closeOnRescan: !itemScan }),
    [itemScan, shipments.scanLabel],
  )
  // Beep on every scan (camera or USB scanner): high = found, low double = not found / error (ui-ppc#94).
  const scanSoundEnabled = isScanSoundEnabled(currentDeviceConfig)
  // Row tapped on a list (ui-ppc#188): read-only detail; any scan closes it.
  const [selection, setSelection] = useState(null)
  const cancelRecheckRef = useRef(null)
  const [recheckPickerOpen, setRecheckPickerOpen] = useState(false)
  const onScanResult = useCallback(
    outcome => {
      setSelection(null)
      setRecheckPickerOpen(false)
      cancelRecheckRef.current?.()
      playScanSound(decideScanSound({ enabled: scanSoundEnabled, outcome }))
    },
    [scanSoundEnabled],
  )
  const picking = usePicking({
    companyId: currentCompany?.id,
    deviceId: currentDevice?.device || currentDevice?.id,
    displayId: display?.id,
    onScanResult,
    interceptScan,
    resolveUnknown: resolveLabel,
    scanPicksAll: isDisplayPickingScanPicksAll(currentDeviceConfig),
  })
  packErrorRef.current = () => picking.toast(pt('saveError'), 'danger')
  queuedRef.current = info => {
    picking.toast(`${pt('labelsQueued')}${info?.printer ? ` · ${info.printer}` : ''}`)
  }
  labelResultRef.current = result => {
    if (result?.empty) {
      picking.toast(pt('labelsNone'))
    } else if (result?.ok) {
      const sentTo = shipments.devicePrinterLabel ? `${pt('labelsSentTo')} ${shipments.devicePrinterLabel}` : pt('labelsSent')
      picking.toast(`${sentTo}${result.pages > 1 ? ` (${result.pages})` : ''}${result.failed ? ` · ${result.failed} ${pt('labelsFailed')}` : ''}`)
    } else {
      picking.toast(pt(result?.timeout ? 'labelPrintTimeout' : 'labelPrintError'), 'danger')
    }
  }
  // Lists follow the realtime events (Firebase / socket): an order event reloads them at once (ui-ppc#207).
  // Only a slow safety reload remains: app back to the foreground and every 5 min.
  usePickingRealtimeReload({
    companyId: currentCompany?.id,
    isBackground: isAppInBackground,
    reloadBoard: picking.reload,
    reloadSummary: shipments.reloadSummary,
  })
  const autoPrint = usePickingAutoPrint({
    companyId: currentCompany?.id,
    enabled: isDisplayAutoPrintEnabled(currentDeviceConfig),
  })
  // "Entregas de hoje": summary list + realtime `marketplace.shipment.updated` (ui-ppc#205).
  const delivery = usePickingDelivery({
    companyId: currentCompany?.id,
    summary: shipments.summary,
    reloadSummary: shipments.reloadSummary,
    consume: !isDisplayAutoPrintEnabled(currentDeviceConfig),
  })
  // Shipments whose label went out in this session: a pack shared by several lines prints once.
  const [printedKeys, setPrintedKeys] = useState([])
  const labels = useMemo(
    () => ({
      ...shipments,
      printedKeys,
      markPrinted: keys => setPrintedKeys(current => [...new Set([...current, ...keys])]),
    }),
    [printedKeys, shipments],
  )
  const packingView = picking.screen === 'list' && Boolean(shipments.packing || shipments.scanAlert)
  // A label scan packs the shipment (item scan off): it moves to "Embalados" at once, with the undo window.
  const openPacking = !itemScan && shipments.packing && !shipments.packing.packed ? shipments.packing : null
  useEffect(() => {
    if (openPacking) onPacked(openPacking)
  }, [onPacked, openPacking])
  const undoPacking = useCallback(() => {
    const undone = packedFromScan(openPacking)?.key
    setLocalPacked(current => current.filter(entry => entry.key !== undone))
    shipments.cancelPacking()
  }, [openPacking, shipments.cancelPacking])
  const board = useMemo(
    () => removeShipmentsFromBoard(
      picking.board,
      localPacked.flatMap(entry => entry.orderIds),
      localPacked.flatMap(entry => entry.products),
    ),
    [localPacked, picking.board],
  )
  const pickedGroups = useMemo(() => board.groups.filter(group => group.complete), [board.groups])
  const packed = useMemo(() => packedPackages(localPacked, shipments.summary), [localPacked, shipments.summary])
  const view = useMemo(() => ({ ...picking, board, packed, delivery }), [board, packed, picking, delivery])
  const packingProducts = shipments.packing?.products
  const productIds = useMemo(
    () => [
      ...board.groups.map(group => group.product_id),
      ...pickedGroups.map(group => group.product_id),
      ...packed.flatMap(item => item.products.map(product => product.productId)),
      ...(Array.isArray(packingProducts) ? packingProducts.map(product => product?.product_id) : []),
      ...(picking.notFound?.product?.product_id ? [picking.notFound.product.product_id] : []),
    ],
    [board.groups, pickedGroups, packed, packingProducts, picking.notFound],
  )
  const coverUrls = useProductCoverUrls(productIds)
  const { summary, summaryStatus } = shipments
  const detail = picking.screen === 'list' && !packingView
    ? itemDetail(selection, {
      groups: board.groups,
      packed,
      shipments: summaryStatus === SUMMARY_STATUS_READY ? summary.shipments : null,
    })
    : null
  const openQuantity = group => {
    setSelection(null)
    picking.openGroup(group)
  }
  const onRechecked = useCallback(async result => {
    setLocalPacked(current => withoutRechecked(current, result?.order_ids))
    await Promise.all([shipments.reloadSummary(false), picking.reload()])
  }, [picking.reload, shipments.reloadSummary])
  const recheck = usePickingRecheck({
    companyId: currentCompany?.id,
    deviceId: currentDevice?.device || currentDevice?.id,
    displayId: display?.id,
    toast: picking.toast,
    onDone: onRechecked,
  })
  cancelRecheckRef.current = recheck.cancel
  const recheckAllowed = isDisplayPickingRecheckAllowed(currentDeviceConfig)
  const detailRecheck = detail && recheckAllowed
    ? recheckTargetOfSelection(selection, { groups: board.groups, packed })
    : null
  const { width } = useWindowDimensions()
  const isWide = width >= 900
  const assistantCode = displayAssistantCode(picking)
  const hasScreen = (picking.screen === 'list' && !packingView) || ['product', 'choose', 'consult', 'notFound'].includes(picking.screen)
  const { totals } = board

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
      <HiddenScannerInput enabled={Boolean(currentCompany?.id)} onScan={picking.handleScan} />
      <EmbeddedCameraScanner deviceConfig={currentDeviceConfig} enabled={Boolean(currentCompany?.id)} onScan={picking.handleScan} />
      <View style={styles.header}>
        <View style={styles.headerTitleWrap}>
          <Text accessibilityRole="header" style={styles.headerTitle}>{display?.display || pt('title')}</Text>
          <Text style={styles.headerSubtitle}>{pt('subtitle')}</Text>
        </View>
        <View style={styles.pill}>
          <Text style={styles.pillText}>
            {`${totals.pendingGroups} ${pt('toPick')} · ${formatQuantity(totals.pendingUnits)} ${pt('units')}`}
          </Text>
        </View>
        <View style={[styles.pill, styles.pillSuccess]}>
          <Text style={[styles.pillText, styles.pillSuccessText]}>{`${pickedGroups.length} ${pt('picked')}`}</Text>
        </View>
        {packed.length ? (
          <View style={[styles.pill, styles.pillSuccess]}>
            <Text style={[styles.pillText, styles.pillSuccessText]}>{`${packed.length} ${pt('packed')}`}</Text>
          </View>
        ) : null}
        <View style={[styles.pill, styles.pillNeutral]}>
          <Text style={styles.pillNeutralText}>{pt('scannerReady')}</Text>
        </View>
        {/* Camera reading on the phone, same path as the USB scanner (app-community#2057). */}
        {/* One print button only (ui-ppc#146), the small printer icon beside the camera (dono, ui-ppc#162). */}
        <CameraScanButton enabled={Boolean(currentCompany?.id)} facing={cameraFacingForDeviceConfig(currentDeviceConfig)} onScan={picking.handleScan} />
        <MarketplaceLabelPrintButton shipments={shipments} />
        {recheckAllowed ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={pt('recheck')}
            onPress={() => setRecheckPickerOpen(true)}
            style={styles.headerRecheck}
          >
            <Text style={styles.labelButtonText}>{`↺ ${pt('recheck')}`}</Text>
          </Pressable>
        ) : null}
        {/* Manual search lives here, never inside a scan result (ui-ppc#71). */}
        <HeaderIconButton icon="magnify" label={pt('searchLabel')} onPress={picking.openSearch} active={Boolean(picking.search)} />
      </View>
      {picking.loadError ? <Text style={styles.errorText}>{pt('loadError')}</Text> : null}
      <MarketplacePrintPanel shipments={shipments} />
      {autoPrint.jobs.length > 0 ? (
        <DisplayConferenceAutoPrintDispatcher
          display={display}
          displayId={display?.id}
          orderIds={autoPrint.jobs}
          orderFilter={AUTO_PRINT_FILTER_FLEX}
          onJobSettled={autoPrint.settle}
        />
      ) : null}

      {packingView ? (
        <View style={{ flex: 1 }}>
          {itemScan || shipments.scanAlert ? (
            <>
              <Pressable
                accessibilityRole="button"
                onPress={shipments.packing ? shipments.closePacking : shipments.dismissScanAlert}
                style={[styles.secondaryButton, { alignSelf: 'flex-start', margin: 12 }]}
              >
                <Text style={styles.secondaryButtonText}>{pt('closePacking')}</Text>
              </Pressable>
              <ProductConferenceStage shipments={shipments} />
            </>
          ) : (
            <PackageView shipments={shipments} styles={styles} onUndo={undoPacking} coverUrls={coverUrls} />
          )}
        </View>
      ) : null}
      {/* Product assistant beside the scanned product when the company enabled it for PCP (app-community#2141). */}
      {/* Rendered only when a screen shows, so the packing view keeps the whole height as before. */}
      {hasScreen ? (
        <View style={[styles.assistantRow, isWide && styles.assistantRowWide]}>
          <View style={{ flex: 1 }}>
            {picking.screen === 'list' && !packingView ? <ListScreen picking={view} coverUrls={coverUrls} styles={styles} onDetail={setSelection} /> : null}
            {picking.screen === 'product' ? <ProductScreen picking={picking} coverUrls={coverUrls} styles={styles} companyId={currentCompany?.id} /> : null}
            {picking.screen === 'choose' ? <ChooseScreen picking={picking} styles={styles} /> : null}
            {picking.screen === 'consult' ? <ConsultScreen picking={picking} coverUrls={coverUrls} styles={styles} /> : null}
            {picking.screen === 'notFound' ? <NotFoundScreen picking={picking} styles={styles} /> : null}
          </View>
          <DisplayProductAssistant code={assistantCode} companyId={currentCompany?.id} />
        </View>
      ) : null}
      <SearchModal picking={view} styles={styles} />
      {detail ? (
        <DetailModal
          detail={detail}
          coverUrl={coverUrls[normalizeProductId(detail.productId)]}
          companyId={currentCompany?.id}
          styles={styles}
          onClose={() => setSelection(null)}
          onOpenQuantity={openQuantity}
          onScan={picking.handleScan}
          labels={labels}
          onPickOne={picking.pickOne}
          saving={picking.saving}
          onRecheck={detailRecheck ? () => {
            setSelection(null)
            recheck.ask(detailRecheck)
          } : null}
        />
      ) : null}
      {recheckPickerOpen && recheckAllowed ? (
        <RecheckPicker
          choices={recheckChoices({ groups: board.groups, packed })}
          styles={styles}
          onClose={() => setRecheckPickerOpen(false)}
          onChoose={target => {
            setRecheckPickerOpen(false)
            recheck.ask(target)
          }}
          onScan={picking.handleScan}
        />
      ) : null}
      {recheck.target ? <RecheckConfirm recheck={recheck} styles={styles} onScan={picking.handleScan} /> : null}

      {picking.message ? (
        <View accessibilityRole="alert" style={[styles.toast, picking.message.tone === 'danger' && styles.toastDanger]}>
          <Text style={styles.toastText}>{picking.message.text}</Text>
        </View>
      ) : null}
    </SafeAreaView>
  )
}

export default PickingDisplay
