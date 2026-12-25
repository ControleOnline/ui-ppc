import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Image, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useStore } from '@store'

import { useDisplayTheme } from '@controleonline/ui-ppc/src/react/theme/displayTheme'
import useProductCoverUrls, { normalizeProductId } from '../orders/marketplace/useProductCoverUrls'
import createStyles from './index.styles'
import usePicking from './usePicking'
import HiddenScannerInput from '../orders/HiddenScannerInput'
import { formatQuantity, packageRows, searchGroups, swatchOf } from './pickingRules'
import { pt } from './pickingTexts'
import CameraScanButton from '../../../components/scanner/CameraScanButton'
import HeaderIconButton from '../../../components/HeaderIconButton'
import EmbeddedCameraScanner from '../../../components/scanner/EmbeddedCameraScanner'
import { cameraFacingForDeviceConfig } from '../../../components/scanner/embeddedCameraScan'
import useMarketplaceShipments from '../orders/marketplace/useMarketplaceShipments'
import { MarketplaceLabelPrintButton } from '../orders/marketplace/MarketplaceLabelPrintPanel'
import { MarketplacePrintPanel } from '../orders/marketplace/MarketplaceShipmentsPanels'
import ProductConferenceStage from '../orders/marketplace/ProductConferenceStage'
import { removeShipmentsFromBoard } from './pickingRules'
import { formatQuantity as formatItemQuantity, summarizePackage } from '../orders/marketplace/productConference'
import { isDisplayLabelPrintEnabled, isDisplayPackingItemScanEnabled, isDisplayPickingScanPicksAll } from '../orders/marketplace/labelPrintSetting'
import { formatShipmentDetails } from '../orders/marketplace/ProductConferenceStage'
import { buildPackInfo, labelTargets, packBadgeText } from '../orders/marketplace/labelOrderIds'
import DisplayConferenceAutoPrintDispatcher from '../orders/DisplayConferenceAutoPrintDispatcher'
import { AUTO_PRINT_FILTER_FLEX } from '../orders/conferenceAutoPrint'
import { isDisplayAutoPrintEnabled } from '../products/autoPrint'
import usePickingAutoPrint from './usePickingAutoPrint'
import { decideScanSound, isScanSoundEnabled } from './scanSound'
import { playScanSound } from './scanSoundPlayer'

/**
 * Picking (separação) display, ui-ppc#41: before packing, the operator picks every product of the
 * pending marketplace shipments, grouped by product + variation. Scan → product screen → type how many
 * → back to the list. Prototype: https://claude.ai/artifact/BfhLM1SogYN5wav5AN5cWY
 */

const Variations = ({ group, styles, big = false }) => {
  const variations = Array.isArray(group?.variations) ? group.variations : []
  if (!variations.length) return null
  return variations.map((variation, index) => {
    const swatch = swatchOf(variation)
    return (
      <View key={`${variation.label}-${index}`} style={big ? styles.bigChip : styles.chip}>
        {swatch ? <View style={[big ? styles.bigSwatch : styles.swatch, { backgroundColor: swatch }]} /> : null}
        <Text style={big ? styles.bigChipText : styles.chipText}>
          {variation.label ? `${variation.label}: ${variation.value}` : variation.value}
        </Text>
      </View>
    )
  })
}

const Thumb = ({ group, coverUrl, styles, big = false }) => (
  <View style={big ? styles.productPhoto : styles.thumb}>
    {coverUrl ? (
      <Image
        accessibilityLabel={group.name}
        source={{ uri: coverUrl }}
        style={big ? styles.productPhotoImage : styles.thumbImage}
        resizeMode={big ? 'contain' : 'cover'}
      />
    ) : (
      <Text style={big ? styles.productInitial : styles.thumbInitial}>{String(group.name || '?').charAt(0).toUpperCase()}</Text>
    )}
  </View>
)

// Small printer button of a product: prints only the labels of the shipments that contain it (ui-ppc#84).
const LabelButton = ({ group, labels, styles }) => {
  if (!labels?.canPrintOrderLabels) return null
  const { orderIds, keys, reprint } = labelTargets(group, labels.printedKeys)
  if (!orderIds.length) return null
  const print = async () => {
    const ok = await labels.printOrderLabels(orderIds)
    if (ok) labels.markPrinted(keys)
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${pt('printLabelHint')}: ${group.name}`}
      disabled={labels.labelPrintLoading}
      onPress={print}
      style={[styles.labelButton, labels.labelPrintLoading && styles.disabled]}
    >
      <Text style={styles.labelButtonText}>{`🖨 ${reprint ? pt('printedAgain') : pt('printLabel')}${orderIds.length > 1 ? ` (${orderIds.length})` : ''}`}</Text>
    </Pressable>
  )
}

// "Pacote com N itens": the products of one shipment go together and share one label.
const PackBadge = ({ group, groups, styles }) => {
  const info = buildPackInfo(group, groups)
  if (!info) return null
  return (
    <View style={styles.packBadge}>
      <Text style={styles.packBadgeText}>{packBadgeText(info)}</Text>
      <Text style={styles.meta}>{`${pt('together')}: ${info.others.join(', ')}`}</Text>
    </View>
  )
}

const PendingRow = ({ group, groups, coverUrl, styles, onPress, onPickOne, saving, labels }) => {
  const percent = group.total > 0 ? Math.min(100, Math.round((100 * group.picked) / group.total)) : 0
  return (
    <Pressable accessibilityRole="button" onPress={() => onPress(group)} style={styles.row}>
      <Thumb group={group} coverUrl={coverUrl} styles={styles} />
      <View style={styles.rowInfo}>
        <Text style={styles.rowName}>{group.name}</Text>
        <View style={styles.chips}>
          <Variations group={group} styles={styles} />
          <Text style={styles.meta}>{`${pt('sku')} ${group.sku || '—'} · ${group.orders} ${pt('orders')}`}</Text>
        </View>
        <PackBadge group={group} groups={groups} styles={styles} />
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${percent}%` }]} />
        </View>
      </View>
      <View style={styles.rowCount}>
        <Text style={styles.meta}>{`${pt('pickedOf')} ${formatQuantity(group.picked)} ${pt('of')} ${formatQuantity(group.total)}`}</Text>
        <Text style={styles.rowCountNumber}>{formatQuantity(group.remaining)}</Text>
        <Text style={styles.meta}>{pt('left')}</Text>
      </View>
      <View style={styles.rowActions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${pt('pickOneHint')}: ${group.name}`}
          disabled={saving}
          onPress={() => onPickOne?.(group)}
          style={[styles.pickButton, saving && styles.disabled]}
        >
          <Text style={styles.pickButtonText}>{`✓ ${pt('pickOne')}`}</Text>
        </Pressable>
        <LabelButton group={group} labels={labels} styles={styles} />
      </View>
    </Pressable>
  )
}

const PickedRow = ({ group, styles, onPress, labels }) => (
  <Pressable accessibilityRole="button" onPress={() => onPress(group)} style={styles.doneRow}>
    <View style={styles.doneIcon}><Text style={styles.doneIconText}>✓</Text></View>
    <View style={styles.rowInfo}>
      <Text style={styles.doneName}>{group.name}</Text>
      <Text style={styles.meta}>
        {[group.variations?.map(v => v.value).join(' · '), `${formatQuantity(group.total)} ${pt('units')}`].filter(Boolean).join(' · ')}
      </Text>
    </View>
    <Text style={styles.doneLabel}>{pt('picked')}</Text>
    <LabelButton group={group} labels={labels} styles={styles} />
  </Pressable>
)

const ListScreen = ({ picking, coverUrls, styles, labels }) => {
  const { board, loading } = picking
  const pending = board.groups.filter(group => !group.complete)
  const picked = board.groups.filter(group => group.complete)

  if (loading) return <Text style={styles.loadingText}>{pt('loading')}</Text>

  return (
    <ScrollView contentContainerStyle={styles.body}>
      <View style={styles.pendingColumn}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>{pt('pendingTitle')}</Text>
          <Text style={styles.sectionHint}>{pt('scanHint')}</Text>
        </View>
        {pending.map(group => (
          <PendingRow
            key={group.key}
            group={group}
            groups={board.groups}
            coverUrl={coverUrls[normalizeProductId(group.product_id)]}
            styles={styles}
            onPress={picking.openGroup}
            onPickOne={picking.pickOne}
            saving={picking.saving}
            labels={labels}
          />
        ))}
        {!pending.length && picked.length ? (
          <View accessibilityRole="alert" style={[styles.banner, styles.bannerSuccess]}>
            <Text style={styles.bannerTitle}>{pt('doneTitle')}</Text>
            <Text style={styles.bannerText}>{pt('doneText')}</Text>
          </View>
        ) : null}
        {!pending.length && !picked.length ? (
          <View style={[styles.banner, styles.bannerNeutral]}>
            <Text style={styles.bannerTitleNeutral}>{pt('emptyTitle')}</Text>
            <Text style={styles.bannerText}>{pt('emptyText')}</Text>
          </View>
        ) : null}
      </View>
      <View style={styles.pickedColumn}>
        <Text style={styles.sectionTitle}>{pt('pickedTitle')}</Text>
        {picked.map(group => (
          <PickedRow key={group.key} group={group} styles={styles} onPress={picking.openGroup} labels={labels} />
        ))}
      </View>
    </ScrollView>
  )
}

const ProductScreen = ({ picking, coverUrls, styles }) => {
  const group = picking.current
  const inputRef = useRef(null)

  // The numeric keypad types straight into the field: keep the focus there while the product is open.
  useEffect(() => {
    if (group && !group.complete) {
      const timer = setTimeout(() => inputRef.current?.focus?.(), 50)
      return () => clearTimeout(timer)
    }
    return undefined
  }, [group])

  if (!group) return null
  const barcode = Array.isArray(group.barcodes) && group.barcodes.length ? group.barcodes.join(', ') : pt('noEan')

  return (
    <ScrollView contentContainerStyle={styles.productWrap}>
      <Thumb group={group} coverUrl={coverUrls[normalizeProductId(group.product_id)]} styles={styles} big />
      <View style={styles.productInfo}>
        {group.complete ? (
          <View accessibilityRole="alert" style={styles.alreadyBanner}>
            <Text style={styles.alreadyText}>
              {`${pt('alreadyPicked')} — ${formatQuantity(group.total)} ${pt('of')} ${formatQuantity(group.total)}`}
            </Text>
          </View>
        ) : null}
        <Text style={styles.productName}>{group.name}</Text>
        <View style={styles.chips}><Variations group={group} styles={styles} big /></View>
        <Text style={styles.meta}>
          {`${pt('sku')} ${group.sku || '—'} · ${pt('ean')} ${barcode} · ${group.orders} ${pt('orders')}`}
        </Text>
        <View style={styles.statGrid}>
          <View style={styles.stat}>
            <Text style={styles.statLabel}>{pt('toPickBox')}</Text>
            <Text style={styles.statValue}>{formatQuantity(group.total)}</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statLabel}>{pt('pickedBox')}</Text>
            <Text style={[styles.statValue, styles.statValueSuccess]}>{formatQuantity(group.picked)}</Text>
          </View>
          <View style={[styles.stat, styles.statLeft]}>
            <Text style={styles.statLabel}>{pt('leftBox')}</Text>
            <Text style={[styles.statValue, styles.statValueAccent]}>{formatQuantity(group.remaining)}</Text>
          </View>
        </View>

        {!group.complete ? (
          <View style={{ gap: 8 }}>
            <Text nativeID="picking-quantity-label" style={styles.fieldLabel}>{pt('howMany')}</Text>
            <View style={styles.quantityRow}>
              <TextInput
                ref={inputRef}
                accessibilityLabel={pt('howMany')}
                accessibilityLabelledBy="picking-quantity-label"
                autoFocus
                keyboardType="numeric"
                inputMode="numeric"
                placeholder={formatQuantity(group.remaining)}
                value={picking.quantity}
                onChangeText={picking.setQuantity}
                onSubmitEditing={event => picking.submitQuantity(event?.nativeEvent?.text ?? picking.quantity)}
                blurOnSubmit={false}
                editable={!picking.saving}
                style={styles.quantityInput}
              />
              <Pressable
                accessibilityRole="button"
                disabled={picking.saving}
                onPress={() => picking.submitQuantity()}
                style={[styles.primaryButton, picking.saving && styles.disabled]}
              >
                <Text style={styles.primaryButtonText}>{pt('confirm')}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={picking.saving}
                onPress={picking.pickAll}
                style={[styles.secondaryButton, { minHeight: 64 }, picking.saving && styles.disabled]}
              >
                <Text style={styles.secondaryButtonText}>{`${pt('pickAll')} (${formatQuantity(group.remaining)})`}</Text>
              </Pressable>
            </View>
            <Text style={styles.meta}>{pt('quantityHint')}</Text>
          </View>
        ) : null}

        <View style={styles.footerActions}>
          <Pressable accessibilityRole="button" onPress={picking.backToList} style={styles.secondaryButton}>
            <Text style={styles.secondaryButtonText}>{pt('back')}</Text>
          </Pressable>
          {Number(group.picked) > 0 ? (
            <Pressable accessibilityRole="button" disabled={picking.saving} onPress={picking.undoOne} style={styles.linkButton}>
              <Text style={styles.linkButtonText}>{pt('undoOne')}</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    </ScrollView>
  )
}

const ChooseScreen = ({ picking, styles }) => (
  <ScrollView contentContainerStyle={styles.chooseWrap}>
    <Text style={styles.productName}>{pt('chooseTitle')}</Text>
    <Text style={styles.sectionHint}>{pt('chooseHint')}</Text>
    <View style={styles.chooseGrid}>
      {picking.choices.map(group => {
        const swatch = swatchOf(group.variations?.[0])
        return (
          <Pressable key={group.key} accessibilityRole="button" onPress={() => picking.openGroup(group)} style={styles.chooseCard}>
            {swatch ? <View style={[styles.chooseSwatch, { backgroundColor: swatch }]} /> : null}
            <Text style={styles.chooseValue}>{group.variations?.map(v => v.value).join(' · ') || group.name}</Text>
            <Text style={styles.meta}>{group.name}</Text>
            <Text style={styles.meta}>
              {group.complete ? pt('alreadyPicked') : `${pt('left')} ${formatQuantity(group.remaining)}`}
            </Text>
          </Pressable>
        )
      })}
    </View>
    <Pressable accessibilityRole="button" onPress={picking.backToList} style={[styles.secondaryButton, { alignSelf: 'flex-start' }]}>
      <Text style={styles.secondaryButtonText}>{pt('back')}</Text>
    </Pressable>
  </ScrollView>
)

const formatMoney = value => {
  const amount = Number(value)
  return Number.isFinite(amount) && amount > 0
    ? amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
    : '—'
}

/**
 * Product lookup (ui-ppc#115): a product scanned with nothing to pick. Shows photo, price, stock per
 * warehouse and Full; nothing is recorded. Closes by itself or on the next scan.
 */
const ConsultScreen = ({ picking, coverUrls, styles }) => {
  const info = picking.notFound
  const product = info?.product
  if (!product) return null
  const stock = product.stock || { warehouses: [], own: 0, full: null }
  const barcodes = Array.isArray(product.barcodes) && product.barcodes.length ? product.barcodes.join(', ') : info.code

  return (
    <ScrollView contentContainerStyle={styles.productWrap}>
      <Thumb group={product} coverUrl={coverUrls[normalizeProductId(product.product_id)]} styles={styles} big />
      <View style={styles.productInfo}>
        <View accessibilityRole="alert" style={styles.consultBanner}>
          <Text style={styles.consultBannerText}>{`${pt('consultTitle')} · ${pt('consultHint')}`}</Text>
        </View>
        <Text style={styles.productName}>{product.name}</Text>
        <Text style={styles.meta}>{`${pt('sku')} ${product.sku || '—'} · ${pt('ean')} ${barcodes}`}</Text>
        <View style={styles.statGrid}>
          <View style={styles.stat}>
            <Text style={styles.statLabel}>{pt('price')}</Text>
            <Text style={styles.statValue}>{formatMoney(product.price)}</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statLabel}>{pt('stockOwn')}</Text>
            <Text style={styles.statValue}>{formatQuantity(stock.own)}</Text>
          </View>
          <View style={[styles.stat, styles.statLeft]}>
            <Text style={styles.statLabel}>{pt('stockFull')}</Text>
            <Text style={[styles.statValue, styles.statValueAccent]}>{stock.full === null || stock.full === undefined ? '—' : formatQuantity(stock.full)}</Text>
          </View>
        </View>
        <Text style={styles.fieldLabel}>{pt('stockByWarehouse')}</Text>
        {stock.warehouses?.length ? stock.warehouses.map(warehouse => (
          <View key={warehouse.id || warehouse.name} style={styles.resultRow}>
            <Text style={[styles.doneName, { flex: 1 }]}>{warehouse.name || '—'}</Text>
            <Text style={styles.rowCountNumberSmall}>{formatQuantity(warehouse.available)}</Text>
          </View>
        )) : <Text style={styles.meta}>{pt('noStock')}</Text>}
        <Text style={styles.alertHint}>{pt('autoClose')}</Text>
        <Pressable accessibilityRole="button" onPress={picking.backToList} style={[styles.secondaryButton, { alignSelf: 'flex-start' }]}>
          <Text style={styles.secondaryButtonText}>{pt('back')}</Text>
        </Pressable>
      </View>
    </ScrollView>
  )
}

// Neither a product nor a label (ui-ppc#115). No search here (ui-ppc#71): the magnifier in the header
// opens it, and right after this screen the product chosen there learns the code.
const NotFoundScreen = ({ picking, styles }) => {
  const info = picking.notFound
  if (!info) return null

  return (
    <ScrollView contentContainerStyle={styles.centerWrap}>
      <View accessibilityRole="alert" style={styles.alertCard}>
        <Text style={styles.alertTitle}>{pt('unknownCode')}</Text>
        <Text style={styles.alertText}>{info.code}</Text>
        <Text style={styles.alertHint}>{pt('unknownCodeHint')}</Text>
        <Text style={styles.alertHint}>{pt('autoClose')}</Text>
        <View style={styles.footerActions}>
          <Pressable accessibilityRole="button" onPress={picking.backToList} style={styles.secondaryButton}>
            <Text style={styles.secondaryButtonText}>{pt('back')}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={picking.openSearch} style={styles.secondaryButton}>
            <Text style={styles.secondaryButtonText}>{`🔍 ${pt('searchLabel')}`}</Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  )
}

// Manual search by SKU or name (magnifier next to the camera, ui-ppc#71).
const SearchModal = ({ picking, styles }) => {
  const [query, setQuery] = useState('')
  const open = Boolean(picking.search)
  const results = useMemo(() => searchGroups(picking.board.groups, query).slice(0, 8), [picking.board.groups, query])
  useEffect(() => {
    if (!open) setQuery('')
  }, [open])
  if (!open) return null
  const code = picking.search?.code

  return (
    <Modal animationType="fade" transparent visible onRequestClose={picking.closeSearch}>
      <View style={styles.modalBackdrop}>
        <Pressable accessibilityLabel={pt('back')} onPress={picking.closeSearch} style={styles.modalDismissArea} />
        <View accessibilityViewIsModal style={styles.searchCard}>
          <Text style={styles.sectionTitle}>{pt('searchLabel')}</Text>
          {code ? <Text style={styles.meta}>{`${pt('linkCodeHint')} ${code}`}</Text> : null}
          <TextInput
            accessibilityLabel={pt('searchLabel')}
            autoFocus
            placeholder={pt('searchPlaceholder')}
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={() => {
              // A code typed or scanned into the field is a new scan.
              if (/^\d{8,}$/.test(query.trim())) {
                picking.closeSearch()
                picking.handleScan(query)
              }
            }}
            style={styles.searchInput}
          />
          <ScrollView style={{ maxHeight: 360 }}>
            {results.map(group => (
              <View key={group.key} style={styles.resultRow}>
                <View style={styles.rowInfo}>
                  <Text numberOfLines={2} style={styles.doneName}>{group.name}</Text>
                  <Text style={styles.meta}>
                    {[group.variations?.map(v => v.value).join(' · '), `${pt('sku')} ${group.sku || '—'}`].filter(Boolean).join(' · ')}
                  </Text>
                </View>
                <Pressable accessibilityRole="button" onPress={() => picking.linkAndOpen(group)} style={styles.secondaryButton}>
                  <Text style={styles.secondaryButtonText}>{code ? pt('linkCode') : pt('open')}</Text>
                </Pressable>
              </View>
            ))}
            {query.trim() && !results.length ? <Text style={styles.meta}>{pt('searchEmpty')}</Text> : null}
          </ScrollView>
          <Pressable accessibilityRole="button" onPress={picking.closeSearch} style={[styles.secondaryButton, { alignSelf: 'flex-end' }]}>
            <Text style={styles.secondaryButtonText}>{pt('back')}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  )
}

// Label scanned: everything inside the package and one big button to close it (ui-ppc#85).
// Read-only twin of PendingRow: same photo/name/variation layout, quantity shown big as text.
const PackageRow = ({ row, coverUrl, styles }) => (
  <View style={styles.row}>
    <Thumb group={row} coverUrl={coverUrl} styles={styles} />
    <View style={styles.rowInfo}>
      <Text style={styles.rowName}>{row.name}</Text>
      <View style={styles.chips}><Variations group={row} styles={styles} /></View>
    </View>
    <Text accessibilityLabel={`${formatItemQuantity(row.quantity)} ${pt('units')}`} style={styles.rowCountNumber}>
      {`${formatItemQuantity(row.quantity)}×`}
    </Text>
  </View>
)

const PackageView = ({ shipments, styles, onUndo, coverUrls }) => {
  const summary = summarizePackage(shipments.packing)
  return (
    <ScrollView contentContainerStyle={styles.body}>
      <View style={styles.pendingColumn}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            {`${summary.packed ? pt('packageTitle') : pt('packedTitle')} · ${summary.itemCount} ${pt('items')} · ${formatItemQuantity(summary.totalUnits)} ${pt('units')}`}
          </Text>
          {formatShipmentDetails(shipments.packing) ? (
            <Text style={styles.packageDetails}>{formatShipmentDetails(shipments.packing)}</Text>
          ) : null}
          <Text style={styles.sectionHint}>{pt('packageHint')}</Text>
        </View>
        {summary.packed ? (
          <View accessibilityRole="alert" style={[styles.banner, styles.bannerNeutral]}>
            <Text style={styles.bannerTitleNeutral}>{pt('packageAlreadyClosed')}</Text>
          </View>
        ) : null}
        {packageRows(summary.items).map(row => (
          <PackageRow key={row.key} row={row} coverUrl={coverUrls[normalizeProductId(row.product_id)]} styles={styles} />
        ))}
        <Pressable accessibilityRole="button" onPress={shipments.closePacking} style={[styles.primaryButton, { minHeight: 72 }]}>
          <Text style={styles.primaryButtonText}>{summary.packed ? pt('back') : pt('closePackage')}</Text>
        </Pressable>
        {!summary.packed ? (
          <Pressable accessibilityRole="button" onPress={onUndo} style={[styles.secondaryButton, { alignSelf: 'flex-start' }]}>
            <Text style={styles.secondaryButtonText}>{pt('undoPacking')}</Text>
          </Pressable>
        ) : null}
      </View>
    </ScrollView>
  )
}

// Time to undo a label scan before the shipment is marked as packed.
const PACKED_UNDO_MS = 6000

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
  const shipments = useMarketplaceShipments({
    companyId: currentCompany?.id,
    enabled: true,
    onLabelPrintResult,
    labelPrintEnabled: isDisplayLabelPrintEnabled(currentDeviceConfig),
    scanEnabled: false,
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
  const onScanResult = useCallback(
    outcome => playScanSound(decideScanSound({ enabled: scanSoundEnabled, outcome })),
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
  labelResultRef.current = result => {
    if (result?.empty) {
      picking.toast(pt('labelsNone'))
    } else if (result?.ok) {
      picking.toast(`${pt('labelsSent')}${result.pages > 1 ? ` (${result.pages})` : ''}${result.failed ? ` · ${result.failed} ${pt('labelsFailed')}` : ''}`)
    } else {
      picking.toast(pt('labelPrintError'), 'danger')
    }
  }
  const autoPrint = usePickingAutoPrint({
    companyId: currentCompany?.id,
    enabled: isDisplayAutoPrintEnabled(currentDeviceConfig),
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
  // Shipments packed by their label scan leave the list at once (the API drops them on the next load).
  const [packedOrderIds, setPackedOrderIds] = useState([])
  const openOrderId = !itemScan && shipments.packing && !shipments.packing.packed ? Number(shipments.packing.order_id) : 0
  useEffect(() => {
    if (openOrderId) setPackedOrderIds(current => (current.includes(openOrderId) ? current : [...current, openOrderId]))
  }, [openOrderId])
  const undoPacking = useCallback(() => {
    setPackedOrderIds(current => current.filter(id => id !== openOrderId))
    shipments.cancelPacking()
  }, [openOrderId, shipments.cancelPacking])
  const board = useMemo(() => removeShipmentsFromBoard(picking.board, packedOrderIds), [packedOrderIds, picking.board])
  const view = useMemo(() => ({ ...picking, board }), [board, picking])
  const packingProducts = shipments.packing?.products
  const productIds = useMemo(
    () => [
      ...board.groups.map(group => group.product_id),
      ...(Array.isArray(packingProducts) ? packingProducts.map(product => product?.product_id) : []),
      ...(picking.notFound?.product?.product_id ? [picking.notFound.product.product_id] : []),
    ],
    [board.groups, packingProducts, picking.notFound],
  )
  const coverUrls = useProductCoverUrls(productIds)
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
          <Text style={[styles.pillText, styles.pillSuccessText]}>{`${totals.pickedGroups} ${pt('picked')}`}</Text>
        </View>
        <View style={[styles.pill, styles.pillNeutral]}>
          <Text style={styles.pillNeutralText}>{pt('scannerReady')}</Text>
        </View>
        {/* Camera reading on the phone, same path as the USB scanner (app-community#2057). */}
        <MarketplaceLabelPrintButton shipments={shipments} />
        <CameraScanButton enabled={Boolean(currentCompany?.id)} facing={cameraFacingForDeviceConfig(currentDeviceConfig)} onScan={picking.handleScan} />
        {/* Manual search lives here, never inside a scan result (ui-ppc#71). */}
        <HeaderIconButton icon="magnify" label={pt('searchLabel')} onPress={picking.openSearch} active={Boolean(picking.search)} />
      </View>
      {shipments.printEnabled ? (
        <View style={styles.topActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={pt('printLabelsTop')}
            onPress={shipments.printPanelOpen ? shipments.closePrintPanel : shipments.openPrintPanel}
            style={styles.topPrintButton}
          >
            <Text style={styles.topPrintButtonText}>{`🖨 ${pt('printLabelsTop')}${shipments.summary.unprinted ? ` (${shipments.summary.unprinted})` : ''}`}</Text>
          </Pressable>
        </View>
      ) : null}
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
      {picking.screen === 'list' && !packingView ? <ListScreen picking={view} coverUrls={coverUrls} styles={styles} labels={labels} /> : null}
      {picking.screen === 'product' ? <ProductScreen picking={picking} coverUrls={coverUrls} styles={styles} /> : null}
      {picking.screen === 'choose' ? <ChooseScreen picking={picking} styles={styles} /> : null}
      {picking.screen === 'consult' ? <ConsultScreen picking={picking} coverUrls={coverUrls} styles={styles} /> : null}
      {picking.screen === 'notFound' ? <NotFoundScreen picking={picking} styles={styles} /> : null}
      <SearchModal picking={view} styles={styles} />

      {picking.message ? (
        <View accessibilityRole="alert" style={[styles.toast, picking.message.tone === 'danger' && styles.toastDanger]}>
          <Text style={styles.toastText}>{picking.message.text}</Text>
        </View>
      ) : null}
    </SafeAreaView>
  )
}

export default PickingDisplay
