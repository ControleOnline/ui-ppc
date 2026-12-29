import React from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'

import { normalizeProductId } from '../../orders/marketplace/useProductCoverUrls'
import { buildPackInfo, labelTargets, packBadgeText } from '../../orders/marketplace/labelOrderIds'
import { resolveBrand } from '../../orders/marketplace/channelBrands'
import { formatQuantity } from '../pickingRules'
import { arrangeLists, LIST_PACKED, LIST_PENDING, LIST_PICKED } from '../pickingLists'
import { recheckTargetOfGroup, recheckTargetOfPackage } from '../pickingRecheck'
import { pt } from '../pickingTexts'
import { QuantityBadge, Thumb, Variations } from './PickingParts'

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

// "Reconferir" beside the print button; hidden when the display does not allow it (`onRecheck` null).
const RecheckButton = ({ target, onRecheck, styles }) => {
  if (!onRecheck || !target) return null
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${pt('recheck')}: ${target.name}`}
      onPress={event => {
        event?.stopPropagation?.()
        onRecheck(target)
      }}
      style={styles.labelButton}
    >
      <Text style={styles.labelButtonText}>{`↺ ${pt('recheck')}`}</Text>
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
    <Pressable accessibilityRole="button" onPress={() => onPress({ key: group.key })} style={styles.row}>
      <View style={styles.rowMain}>
      <QuantityBadge quantity={group.total} styles={styles} />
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

const PickedRow = ({ group, coverUrl, styles, onPress, labels, onRecheck }) => (
  <Pressable accessibilityRole="button" onPress={() => onPress({ key: group.key })} style={styles.doneRow}>
    <View style={styles.doneMain}>
      <QuantityBadge quantity={group.total} styles={styles} />
      <Thumb group={group} coverUrl={coverUrl} styles={styles} />
      <View style={styles.doneInfo}>
        <Text style={styles.doneName}>{group.name}</Text>
        {group.variations?.length ? <Text style={styles.meta}>{group.variations.map(v => v.value).join(' · ')}</Text> : null}
      </View>
    </View>
    <Text style={styles.doneLabel}>{pt('picked')}</Text>
    <LabelButton group={group} labels={labels} styles={styles} />
    <RecheckButton target={recheckTargetOfGroup(group)} onRecheck={onRecheck} styles={styles} />
  </Pressable>
)

// One scanned package (one label): one line per product; the label can be printed again while the order is known.
const PackedRow = ({ item, coverUrls, styles, onPress, labels, onRecheck }) => (
  <View style={styles.packedCard}>
    {item.products.map((product, index) => (
      <Pressable
        key={`${product.productId}-${index}`}
        accessibilityRole="button"
        onPress={() => onPress({ packageKey: item.key, index })}
        style={[styles.doneMain, styles.packedLine]}
      >
        <QuantityBadge quantity={product.quantity} styles={styles} />
        <Thumb group={product} coverUrl={coverUrls[normalizeProductId(product.productId)]} styles={styles} />
        <View style={styles.doneInfo}>
          <Text style={styles.doneName}>{product.name}</Text>
          {product.variation ? <Text style={styles.meta}>{product.variation}</Text> : null}
        </View>
      </Pressable>
    ))}
    <View style={styles.packedFooter}>
      <Text style={[styles.meta, styles.packedMeta]}>
        {[[resolveBrand(item.channel).label, item.mode].filter(Boolean).join(' '), item.externalCode ? `${pt('order')} ${item.externalCode}` : ''].filter(Boolean).join(' · ')}
      </Text>
      <Text style={styles.doneLabel}>{pt('packedOne')}</Text>
      {item.orderId ? <LabelButton group={{ name: item.products[0]?.name || item.externalCode, order_ids: [item.orderId] }} labels={labels} styles={styles} /> : null}
      <RecheckButton target={recheckTargetOfPackage(item)} onRecheck={onRecheck} styles={styles} />
    </View>
  </View>
)

// A tap on a row only opens its detail (`onDetail`): picking and packing stay on the buttons and the scanner.
const ListScreen = ({ picking, coverUrls, styles, labels, onDetail, onRecheck }) => {
  const { board, loading } = picking
  const pending = board.groups.filter(group => !group.complete)
  const picked = board.groups.filter(group => group.complete)
  const packed = Array.isArray(picking.packed) ? picking.packed : []
  // An empty list is not rendered; the first one with items takes the main column (the focus).
  const { main, side } = arrangeLists({ pending: pending.length, picked: picked.length, packed: packed.length })

  if (loading) return <Text style={styles.loadingText}>{pt('loading')}</Text>

  const lists = {
    [LIST_PENDING]: {
      title: pt('pendingTitle'),
      hint: pt('scanHint'),
      rows: () => pending.map(group => (
        <PendingRow
          key={group.key}
          group={group}
          groups={board.groups}
          coverUrl={coverUrls[normalizeProductId(group.product_id)]}
          styles={styles}
          onPress={onDetail}
          onPickOne={picking.pickOne}
          saving={picking.saving}
          labels={labels}
        />
      )),
    },
    [LIST_PICKED]: {
      title: pt('pickedTitle'),
      hint: pt('labelHint'),
      rows: () => picked.map(group => (
        <PickedRow
          key={group.key}
          group={group}
          coverUrl={coverUrls[normalizeProductId(group.product_id)]}
          styles={styles}
          onPress={onDetail}
          labels={labels}
          onRecheck={onRecheck}
        />
      )),
    },
    [LIST_PACKED]: {
      title: pt('packedListTitle'),
      hint: '',
      rows: () => packed.map(item => (
        <PackedRow key={item.key} item={item} coverUrls={coverUrls} styles={styles} onPress={onDetail} labels={labels} onRecheck={onRecheck} />
      )),
    },
  }
  const section = (name, focused) => (
    <View key={name} testID={`picking-list-${name}`} style={styles.listSection}>
      <View style={styles.sectionHeader}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>{lists[name].title}</Text>
        {focused && lists[name].hint ? <Text style={styles.sectionHint}>{lists[name].hint}</Text> : null}
      </View>
      {lists[name].rows()}
    </View>
  )

  return (
    <ScrollView contentContainerStyle={styles.body}>
      {main ? (
        <View testID="picking-main-column" style={styles.pendingColumn}>{section(main, true)}</View>
      ) : (
        <View style={styles.pendingColumn}>
          <View style={[styles.banner, styles.bannerNeutral]}>
            <Text style={styles.bannerTitleNeutral}>{pt('emptyTitle')}</Text>
            <Text style={styles.bannerText}>{pt('emptyText')}</Text>
          </View>
        </View>
      )}
      {side.length ? (
        <View testID="picking-side-column" style={styles.pickedColumn}>{side.map(name => section(name, false))}</View>
      ) : null}
    </ScrollView>
  )
}

export default ListScreen
