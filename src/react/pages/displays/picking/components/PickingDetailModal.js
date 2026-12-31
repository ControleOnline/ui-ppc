import React from 'react'
import { Modal, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native'
import { resolveProductCoverUrl } from '@controleonline/ui-products/src/react/domain/productMedia'

import { normalizeProductId } from '../../orders/marketplace/useProductCoverUrls'
import HiddenScannerInput from '../../orders/HiddenScannerInput'
import { labelTargets } from '../../orders/marketplace/labelOrderIds'
import { formatMoney, formatQuantity, quantityTone } from '../pickingRules'
import { pt } from '../pickingTexts'
import usePickingStock from '../usePickingStock'
import useProductRecord from '../useProductRecord'
import { ScreenBar, StockCard, Thumb, Variations } from './PickingParts'
import useModalInsetPadding from '@controleonline/ui-ppc/src/react/utils/useModalInsetPadding'

const COMPACT_WIDTH = 600
const CONDITIONS = { new: 'conditionNew', used: 'conditionUsed' }

const plainText = value => String(value || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()

const orDash = value => (value === null || value === undefined || value === '' ? '—' : value)

const Stat = ({ label, value, styles, valueStyle = null }) => (
  <View style={[styles.stat, styles.detailStat]}>
    <Text style={styles.statLabel}>{label}</Text>
    <Text style={[styles.statValue, valueStyle]}>{value}</Text>
  </View>
)

const Field = ({ label, value, styles }) => (
  <View style={styles.resultRow}>
    <Text style={styles.meta}>{label}</Text>
    <Text style={styles.detailValue}>{orDash(value)}</Text>
  </View>
)

// Prints only the labels of this item's shipments (moved here from the list card, ui-ppc#84/#162).
const LabelAction = ({ group, labels, styles }) => {
  if (!labels?.canPrintOrderLabels || !group) return null
  const { orderIds, keys, reprint } = labelTargets(group, labels.printedKeys)
  if (!orderIds.length) return null
  const print = async () => {
    if (labels.labelPrintLoading) return
    const ok = await labels.printOrderLabels(orderIds)
    if (ok) labels.markPrinted(keys)
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${pt('printLabelHint')}: ${group.name}`}
      accessibilityState={{ busy: Boolean(labels.labelPrintLoading) }}
      onPress={print}
      style={[styles.secondaryButton, labels.labelPrintLoading && styles.disabled]}
    >
      <Text style={styles.secondaryButtonText}>{`🖨 ${reprint ? pt('printedAgain') : pt('printLabel')}${orderIds.length > 1 ? ` (${orderIds.length})` : ''}`}</Text>
    </Pressable>
  )
}

/**
 * Detail of a list row (ui-ppc#188): large photo, quantities, stock and price. The list cards only show
 * information; every action lives here: pick one, label, recheck (or "já saiu") and the quantity screen
 * (`onOpenQuantity`). A scan closes it and follows the usual path.
 */
const DetailModal = ({ detail, coverUrl, companyId, styles, onClose, onOpenQuantity, onScan, onRecheck = null, labels = null, onPickOne = null, saving = false }) => {
  const { width } = useWindowDimensions()
  const insetPadding = useModalInsetPadding()
  const record = useProductRecord(normalizeProductId(detail.productId))
  const stock = usePickingStock({ companyId, group: { product_id: detail.productId, variation_id: detail.variationId } })
  const photo = coverUrl || (record ? resolveProductCoverUrl(record) : null)
  const [year, month, day] = detail.shipBy.split('-')
  const condition = record?.productCondition
  const description = plainText(record?.description)

  return (
    <Modal animationType="fade" transparent visible onRequestClose={onClose}>
      <View style={[styles.modalBackdrop, insetPadding]}>
        <HiddenScannerInput onScan={onScan} />
        <Pressable accessibilityLabel={pt('closeScreen')} onPress={onClose} style={styles.modalDismissArea} />
        <View accessibilityViewIsModal style={styles.detailCard}>
          <ScreenBar title={detail.name} subtitle={`${pt('sku')} ${detail.sku || '—'}`} onClose={onClose} styles={styles} />
          <ScrollView style={styles.detailScroll} contentContainerStyle={styles.productBody}>
            <Thumb
              group={detail}
              coverUrl={photo}
              styles={styles}
              big
              photoStyle={[styles.detailPhoto, width < COMPACT_WIDTH && styles.detailPhotoCompact]}
            />
            {detail.variations.length ? (
              <View style={styles.chips}><Variations group={detail} styles={styles} big /></View>
            ) : null}
            <View style={styles.statGrid}>
              <Stat
                label={pt(detail.packed ? 'orderQuantity' : 'listQuantity')}
                value={formatQuantity(detail.quantity)}
                styles={styles}
                valueStyle={quantityTone(detail.quantity) === 'alert' && styles.qtyTextAlert}
              />
              <Stat label={pt('pickedBox')} value={detail.picked === null ? '—' : formatQuantity(detail.picked)} styles={styles} />
              <Stat label={pt('todayQuantity')} value={detail.today === null ? '—' : formatQuantity(detail.today)} styles={styles} />
              <Stat label={pt('salePrice')} value={formatMoney(record?.price)} styles={styles} valueStyle={styles.detailMoney} />
            </View>
            <Text style={styles.fieldLabel}>{pt('stockTitle')}</Text>
            <StockCard stock={stock} styles={styles} />
            <View style={{ gap: 6 }}>
              <Field label={pt('sku')} value={detail.sku} styles={styles} />
              <Field label={pt('ean')} value={detail.barcodes.join(', ')} styles={styles} />
              <Field label={pt('variation')} value={detail.variations.map(v => v.value).join(' · ')} styles={styles} />
              {detail.externalCode
                ? <Field label={pt('order')} value={detail.externalCode} styles={styles} />
                : <Field label={pt('ordersLabel')} value={detail.orders || null} styles={styles} />}
              <Field label={pt('shipping')} value={detail.shipping} styles={styles} />
              <Field label={pt('shipBy')} value={day ? `${day}/${month}/${year}` : null} styles={styles} />
              <Field label={pt('condition')} value={CONDITIONS[condition] ? pt(CONDITIONS[condition]) : condition} styles={styles} />
            </View>
            {description ? (
              <View style={{ gap: 6 }}>
                <Text style={styles.fieldLabel}>{pt('description')}</Text>
                <Text style={styles.alertText}>{description}</Text>
              </View>
            ) : null}
            {onPickOne && detail.group && !detail.group.complete ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${pt('pickOneHint')}: ${detail.name}`}
                disabled={saving}
                onPress={() => onPickOne(detail.group)}
                style={[styles.pickButton, saving && styles.disabled]}
              >
                <Text style={styles.pickButtonText}>{`✓ ${pt('pickOne')}`}</Text>
              </Pressable>
            ) : null}
            <LabelAction group={detail.labelGroup} labels={labels} styles={styles} />
            {detail.left ? <Text style={styles.doneLabel}>{pt('packedLeft')}</Text> : null}
            {onRecheck ? (
              <Pressable accessibilityRole="button" onPress={onRecheck} style={styles.secondaryButton}>
                <Text style={styles.secondaryButtonText}>{`↺ ${pt('recheck')}`}</Text>
              </Pressable>
            ) : null}
            {detail.group ? (
              <Pressable accessibilityRole="button" onPress={() => onOpenQuantity(detail.group)} style={styles.secondaryButton}>
                <Text style={styles.secondaryButtonText}>{pt(detail.group.complete ? 'fixPicking' : 'enterQuantity')}</Text>
              </Pressable>
            ) : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  )
}

export default DetailModal
