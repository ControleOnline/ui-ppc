import React from 'react'
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native'

import ProductFocusCard from './ProductFocusCard'
import useProductCoverUrls, { normalizeProductId } from './useProductCoverUrls'
import { formatQuantity, pendingProducts, resolveStageScale } from './productConference'
import { formatPackedAt } from './scanAlert'
import { conferenceText } from './conferenceTexts'

const STACK_BELOW_WIDTH = 900

const ALERTS = {
  cancelled: { title: 'alertCancelledTitle', text: 'alertCancelledText', background: '#991B1B' },
  already_shipped: { title: 'alertShippedTitle', text: 'alertShippedText', background: '#991B1B' },
  not_a_label_shipment: { title: 'alertFullTitle', text: 'alertFullText', background: '#1E3A8A' },
  unknown_code: { title: 'alertUnknownTitle', text: 'alertUnknownText', background: '#334155' },
}

/**
 * Shipping conference by products on the TV (ui-ppc#43, prototype accepted by Design): no orders and
 * no people. The scanned shipment shows its products one at a time, the checked ones leave, a shipment
 * scanned again turns red and warnings take the whole screen. Nothing here needs a click.
 */
const ProductConferenceStage = ({ shipments, actions = null }) => {
  const { width } = useWindowDimensions()
  const scale = resolveStageScale(width)
  const stacked = width < STACK_BELOW_WIDTH
  const styles = createStyles(scale)

  const packing = shipments.packing
  const allProducts = Array.isArray(packing?.products) ? packing.products : []
  const remaining = pendingProducts(packing, shipments.checkedProductKeys)
  const coverUrls = useProductCoverUrls(allProducts.map(product => product?.product_id))
  const alert = shipments.scanAlert
  const repeat = Boolean(packing?.packed)
  const focus = remaining[0] || null
  const queue = remaining.slice(1)
  const position = allProducts.length - remaining.length + 1

  let body
  if (alert) {
    const config = ALERTS[alert.reason] || ALERTS.unknown_code
    body = (
      <View accessibilityRole="alert" style={[styles.alert, { backgroundColor: config.background }]}>
        <Text style={styles.alertTitle}>{conferenceText('message', config.title)}</Text>
        <Text style={styles.alertText}>
          {alert.reason === 'unknown_code' && alert.code ? `${conferenceText('message', config.text)} · ${alert.code}` : conferenceText('message', config.text)}
        </Text>
        <Text style={styles.alertHint}>{conferenceText('message', 'alertAutoDismiss')}</Text>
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
        <ProductFocusCard
          product={focus}
          coverUrl={coverUrls[normalizeProductId(focus.product_id)]}
          tone={repeat ? 'repeat' : 'normal'}
          scale={scale}
          stacked={stacked}
        />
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

const createStyles = scale => {
  const s = value => Math.round(value * scale)
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: '#0B1220' },
    content: { flexGrow: 1, paddingHorizontal: s(72), paddingTop: s(40), paddingBottom: s(40), gap: s(32) },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' },
    headerTitle: { fontSize: Math.max(14, s(30)), fontWeight: '600', color: '#94A3B8' },
    headerRight: { flexDirection: 'row', alignItems: 'center', gap: 16 },
    ready: { flexDirection: 'row', alignItems: 'center', gap: s(14) },
    readyDot: { width: Math.max(10, s(16)), height: Math.max(10, s(16)), borderRadius: 99, backgroundColor: '#22C55E' },
    idle: { flexGrow: 1, minHeight: s(700), alignItems: 'center', justifyContent: 'center', gap: s(28) },
    idleTitle: { fontSize: s(84), fontWeight: '800', color: '#F8FAFC', textAlign: 'center' },
    idleText: { fontSize: s(40), color: '#94A3B8', textAlign: 'center' },
    productStage: { flexGrow: 1, gap: s(24), minHeight: s(800) },
    repeatBanner: { backgroundColor: '#B91C1C', borderRadius: s(20), paddingVertical: s(22), paddingHorizontal: s(36) },
    repeatText: { fontSize: s(46), fontWeight: '800', color: '#FFFFFF' },
    queueRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: s(16) },
    queueChip: {
      backgroundColor: '#111827',
      borderWidth: 1,
      borderColor: '#1F2937',
      borderRadius: s(10),
      paddingVertical: s(8),
      paddingHorizontal: s(16),
      maxWidth: s(520),
    },
    queueText: { fontSize: Math.max(13, s(26)), color: '#94A3B8' },
    alert: { flexGrow: 1, minHeight: s(800), borderRadius: s(28), alignItems: 'center', justifyContent: 'center', gap: s(32), padding: s(40) },
    alertTitle: { fontSize: s(96), fontWeight: '800', color: '#FFFFFF', textAlign: 'center' },
    alertText: { fontSize: s(48), color: '#FFFFFF', textAlign: 'center' },
    alertHint: { fontSize: s(30), color: '#FFFFFF', opacity: 0.85, textAlign: 'center' },
  })
}

export default ProductConferenceStage
