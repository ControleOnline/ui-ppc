import React from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'

import { normalizeProductId } from '../../orders/marketplace/useProductCoverUrls'
import { buildPackInfo, labelTargets, packBadgeText } from '../../orders/marketplace/labelOrderIds'
import { formatQuantity } from '../pickingRules'
import { pt } from '../pickingTexts'
import { Thumb, Variations } from './PickingParts'

// Small printer button of a product: prints only the labels of the shipments that contain it (ui-ppc#84).
const LabelButton = ({ group, labels, styles }) => {
  if (!labels?.canPrintOrderLabels) return null
  const { orderIds, keys, reprint } = labelTargets(group, labels.printedKeys)
  if (!orderIds.length) return null
  // Not `disabled` while printing: a disabled Pressable lets the tap fall to the row, which opened
  // the product card (ui-ppc#162). The tap is taken and ignored instead.
  const print = async event => {
    event?.stopPropagation?.()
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
  // The parent keeps the separated products that left the board with their packed shipment.
  const picked = Array.isArray(picking.pickedGroups) ? picking.pickedGroups : board.groups.filter(group => group.complete)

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

export default ListScreen
