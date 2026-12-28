import React from 'react'
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native'

import { useDisplayTheme } from '@controleonline/ui-ppc/src/react/theme/displayTheme'
import ProductFocusCard from './ProductFocusCard'
import useProductCoverUrls, { normalizeProductId } from './useProductCoverUrls'
import { formatQuantity, pendingProducts, resolveStageScale, shipmentDetails } from './productConference'
import { formatPackedAt } from './scanAlert'
import { resolveBrand } from './channelBrands'
import { workedRows } from './workedToday'
import WorkedTodayList, { ChannelLogo } from './WorkedTodayList'
import { conferenceText } from './conferenceTexts'
import DisplayProductAssistant from '../../../../components/assistant/DisplayProductAssistant'
import { productAssistantCode } from '../../../../components/assistant/assistantRules'

const STACK_BELOW_WIDTH = 900

const DETAIL_LABELS = { order: 'detailOrder', mode: 'detailMode', receiver: 'detailReceiver', zip: 'detailZip' }

// "Pedido 2000… · Envio Flex · Para Maria · CEP 07010-000" (ui-ppc#73), on alerts and on the open shipment.
export const formatShipmentDetails = result =>
  shipmentDetails(result).map(row => `${conferenceText('label', DETAIL_LABELS[row.key])} ${row.value}`).join(' · ')

// The scanned label, on the right while products wait to be checked (ui-ppc#22): channel, delivery type and shipment.
const ScannedLabelCard = ({ packing, styles }) => {
  const brand = resolveBrand(packing?.channel)
  const details = formatShipmentDetails(packing)
  return (
    <View accessibilityLabel={conferenceText('label', 'scannedLabel')} style={styles.labelCard}>
      <Text style={styles.queueText}>{conferenceText('label', 'scannedLabel')}</Text>
      <View style={styles.labelBrand}>
        <ChannelLogo brand={brand} size={44} />
        <Text style={styles.labelBrandText}>{[brand.label, packing?.mode].filter(Boolean).join(' ')}</Text>
      </View>
      {details ? <Text style={styles.queueText}>{details}</Text> : null}
    </View>
  )
}

const ALERTS = {
  cancelled: { title: 'alertCancelledTitle', text: 'alertCancelledText', tone: 'error' },
  already_shipped: { title: 'alertShippedTitle', text: 'alertShippedText', tone: 'error' },
  not_a_label_shipment: { title: 'alertFullTitle', text: 'alertFullText', tone: 'info' },
  unknown_code: { title: 'alertUnknownTitle', text: 'alertUnknownText', tone: 'neutral' },
}

/**
 * Shipping conference by products on the TV (ui-ppc#43, prototype accepted by Design): no orders and
 * no people. The scanned shipment shows its products one at a time, the checked ones leave, a shipment
 * scanned again turns red and warnings take the whole screen. Nothing here needs a click.
 * `assistant`: the product assistant block beside the product in focus (app-community#2141), on the
 * Conferência display; the packing view of Separação leaves it off to keep the whole height.
 */
const ProductConferenceStage = ({ shipments, actions = null, assistant = false }) => {
  const { width } = useWindowDimensions()
  const { ppcColors } = useDisplayTheme()
  const scale = resolveStageScale(width)
  const stacked = width < STACK_BELOW_WIDTH
  const styles = createStyles(scale, ppcColors)

  const packing = shipments.packing
  const allProducts = Array.isArray(packing?.products) ? packing.products : []
  const remaining = pendingProducts(packing, shipments.checkedProductKeys)
  const coverUrls = useProductCoverUrls(allProducts.map(product => product?.product_id))
  const alert = shipments.scanAlert
  const repeat = Boolean(packing?.packed)
  const focus = remaining[0] || null
  const queue = remaining.slice(1)
  const position = allProducts.length - remaining.length + 1
  const assistantCode = assistant && focus ? productAssistantCode(focus) : ''

  let body
  if (alert) {
    const config = ALERTS[alert.reason] || ALERTS.unknown_code
    const textTone = styles[`${config.tone}AlertText`]
    body = (
      <View accessibilityRole="alert" style={[styles.alert, styles[`${config.tone}Alert`]]}>
        <Text style={[styles.alertTitle, textTone]}>{conferenceText('message', config.title)}</Text>
        <Text style={[styles.alertText, textTone]}>
          {alert.reason === 'unknown_code' && alert.code ? `${conferenceText('message', config.text)} · ${alert.code}` : conferenceText('message', config.text)}
        </Text>
        {alert.shipment ? (
          <Text style={[styles.alertText, textTone]}>{formatShipmentDetails(alert.shipment)}</Text>
        ) : null}
        {alert.shipment?.products?.length ? (
          <Text style={[styles.alertHint, textTone]}>
            {alert.shipment.products.map(product => `${formatQuantity(product?.quantity)}× ${product?.name || ''}`).join(' · ')}
          </Text>
        ) : null}
        <Text style={[styles.alertHint, textTone]}>{conferenceText('message', 'alertAutoDismiss')}</Text>
      </View>
    )
  } else if (focus) {
    const packedAt = repeat ? formatPackedAt(packing.packed_at) : ''
    body = (
      <View style={styles.productStage}>
        {repeat ? (
          <View accessibilityRole="alert" style={styles.repeatBanner}>
            <Text style={styles.repeatText}>
              {`${conferenceText('message', 'alreadySeparatedBefore')}${packedAt ? ` (em ${packedAt})` : ''}`}
            </Text>
          </View>
        ) : null}
        <View style={[styles.focusRow, !stacked && styles.focusRowWide]}>
          <View style={!stacked && styles.focusMain}>
            <ProductFocusCard
              product={focus}
              coverUrl={coverUrls[normalizeProductId(focus.product_id)]}
              tone={repeat ? 'repeat' : 'normal'}
              scale={scale}
              stacked={stacked}
            />
          </View>
          <View style={!stacked && styles.sideColumn}>
            <ScannedLabelCard packing={packing} styles={styles} />
            {assistantCode ? <DisplayProductAssistant code={assistantCode} /> : null}
          </View>
        </View>
        <View style={styles.queueRow}>
          <Text style={styles.queueText}>
            {allProducts.length > 1
              ? `${conferenceText('label', 'productOf')} ${position}/${allProducts.length} ${conferenceText('label', 'ofShipment')} · ${conferenceText('message', 'scanProductOrNextLabel')}`
              : conferenceText('message', 'scanNextLabel')}
          </Text>
          {queue.map(product => (
            <View key={product.key} style={styles.queueChip}>
              <Text style={styles.queueText} numberOfLines={1}>{`${formatQuantity(product.quantity)}× ${product.name}`}</Text>
            </View>
          ))}
        </View>
      </View>
    )
  } else {
    body = (
      <View style={styles.idle}>
        <Text style={styles.idleTitle}>{conferenceText('message', 'scanTheLabel')}</Text>
        <Text style={styles.idleText}>{conferenceText('message', 'shipmentProductsAppearHere')}</Text>
        {/* Nothing left to scan: the right side is gone and what was worked today stays (ui-ppc#22). */}
        <WorkedTodayList rows={workedRows(shipments.summary)} />
      </View>
    )
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{conferenceText('title', 'shippingConference')}</Text>
        <View style={styles.headerRight}>
          {actions}
          <View style={styles.ready}>
            <View style={styles.readyDot} />
            <Text style={styles.headerTitle}>{conferenceText('label', 'scannerReady')}</Text>
          </View>
        </View>
      </View>
      {body}
    </ScrollView>
  )
}

// Every colour comes from the company's display theme (ui-ppc#49).
const createStyles = (scale, ppcColors) => {
  const s = value => Math.round(value * scale)
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: ppcColors.appBg },
    content: { flexGrow: 1, paddingHorizontal: s(72), paddingTop: s(40), paddingBottom: s(40), gap: s(32) },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' },
    headerTitle: { fontSize: Math.max(14, s(30)), fontWeight: '600', color: ppcColors.textSecondary },
    headerRight: { flexDirection: 'row', alignItems: 'center', gap: 16 },
    ready: { flexDirection: 'row', alignItems: 'center', gap: s(14) },
    readyDot: { width: Math.max(10, s(16)), height: Math.max(10, s(16)), borderRadius: 99, backgroundColor: ppcColors.success },
    idle: { flexGrow: 1, minHeight: s(500), alignItems: 'center', justifyContent: 'center', gap: s(28) },
    sideColumn: { flex: 0.6, gap: s(24) },
    labelCard: { backgroundColor: ppcColors.cardBg, borderWidth: 1, borderColor: ppcColors.border, borderRadius: s(20), padding: s(24), gap: s(16) },
    labelBrand: { flexDirection: 'row', alignItems: 'center', gap: s(16) },
    labelBrandText: { flex: 1, fontSize: Math.max(18, s(40)), fontWeight: '800', color: ppcColors.textPrimary },
    idleTitle: { fontSize: s(84), fontWeight: '800', color: ppcColors.textPrimary, textAlign: 'center' },
    idleText: { fontSize: s(40), color: ppcColors.textPrimary, textAlign: 'center' },
    productStage: { flexGrow: 1, gap: s(24), minHeight: s(800) },
    focusRow: { gap: s(24) },
    focusRowWide: { flexDirection: 'row', alignItems: 'flex-start' },
    focusMain: { flex: 1 },
    repeatBanner: { backgroundColor: ppcColors.danger, borderRadius: s(20), paddingVertical: s(22), paddingHorizontal: s(36) },
    repeatText: { fontSize: s(46), fontWeight: '800', color: ppcColors.onAccent },
    queueRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: s(16) },
    queueChip: {
      backgroundColor: ppcColors.cardBg,
      borderWidth: 1,
      borderColor: ppcColors.border,
      borderRadius: s(10),
      paddingVertical: s(8),
      paddingHorizontal: s(16),
      maxWidth: s(520),
    },
    queueText: { fontSize: Math.max(13, s(26)), color: ppcColors.textPrimary },
    alert: { flexGrow: 1, minHeight: s(800), borderRadius: s(28), alignItems: 'center', justifyContent: 'center', gap: s(32), padding: s(40) },
    errorAlert: { backgroundColor: ppcColors.danger },
    infoAlert: { backgroundColor: ppcColors.cardBg, borderWidth: s(14), borderColor: ppcColors.accentInfo },
    neutralAlert: { backgroundColor: ppcColors.cardBg, borderWidth: s(6), borderColor: ppcColors.textSecondary },
    alertTitle: { fontSize: s(96), fontWeight: '800', color: ppcColors.onAccent, textAlign: 'center' },
    alertText: { fontSize: s(48), color: ppcColors.onAccent, textAlign: 'center' },
    alertHint: { fontSize: s(30), color: ppcColors.onAccent, opacity: 0.85, textAlign: 'center' },
    infoAlertText: { color: ppcColors.accentInfo },
    neutralAlertText: { color: ppcColors.textPrimary },
  })
}

export default ProductConferenceStage
