import React, { memo, useCallback, useMemo, useRef } from 'react'
import { FlatList, Pressable, Text, View, useWindowDimensions } from 'react-native'

import { normalizeProductId } from '../../orders/marketplace/useProductCoverUrls'
import { buildPackInfo, labelTargets, packBadgeText } from '../../orders/marketplace/labelOrderIds'
import { resolveBrand } from '../../orders/marketplace/channelBrands'
import { formatQuantity } from '../pickingRules'
import { arrangeLists, cardColumns, gridRows, LIST_PACKED, LIST_PENDING, LIST_PICKED } from '../pickingLists'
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

const PendingCard = memo(({ group, groups, coverUrl, styles, onPress, onPickOne, saving, labels }) => {
  const percent = group.total > 0 ? Math.min(100, Math.round((100 * group.picked) / group.total)) : 0
  return (
    <Pressable accessibilityRole="button" onPress={() => onPress({ key: group.key })} style={[styles.row, styles.card]}>
      <View style={[styles.rowMain, styles.cardMain]}>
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
      <View style={styles.cardFooter}>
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
      </View>
    </Pressable>
  )
})

const PickedCard = memo(({ group, coverUrl, styles, onPress, labels, onRecheck }) => (
  <Pressable accessibilityRole="button" onPress={() => onPress({ key: group.key })} style={[styles.doneRow, styles.card]}>
    <View style={[styles.doneMain, styles.cardMain]}>
      <QuantityBadge quantity={group.total} styles={styles} />
      <Thumb group={group} coverUrl={coverUrl} styles={styles} />
      <View style={styles.doneInfo}>
        <Text style={styles.doneName}>{group.name}</Text>
        {group.variations?.length ? <Text style={styles.meta}>{group.variations.map(v => v.value).join(' · ')}</Text> : null}
      </View>
    </View>
    <View style={styles.cardFooter}>
      <Text style={styles.doneLabel}>{pt('picked')}</Text>
      <LabelButton group={group} labels={labels} styles={styles} />
      <RecheckButton target={recheckTargetOfGroup(group)} onRecheck={onRecheck} styles={styles} />
    </View>
  </Pressable>
))

// One scanned package (one label): one line per product; the label can be printed again while the order is known.
const PackedCard = memo(({ item, coverUrls, styles, onPress, labels, onRecheck }) => (
  <View style={[styles.packedCard, styles.card]}>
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
      <Text style={styles.doneLabel}>{pt(item.left ? 'packedLeft' : 'packedOne')}</Text>
      {item.orderId ? <LabelButton group={{ name: item.products[0]?.name || item.externalCode, order_ids: item.orderIds?.length ? item.orderIds : [item.orderId] }} labels={labels} styles={styles} /> : null}
      <RecheckButton target={recheckTargetOfPackage(item)} onRecheck={onRecheck} styles={styles} />
    </View>
  </View>
))

/**
 * The printing state and the pick action are new objects on every render; the memoised cards get stable
 * ones that always call the latest.
 */
const useStableActions = (labels, pickOne) => {
  const latest = useRef({})
  latest.current = { labels, pickOne }
  const { canPrintOrderLabels, labelPrintLoading, printedKeys } = labels || {}
  const stableLabels = useMemo(() => ({
    canPrintOrderLabels,
    labelPrintLoading,
    printedKeys,
    printOrderLabels: orderIds => latest.current.labels.printOrderLabels(orderIds),
    markPrinted: keys => latest.current.labels.markPrinted(keys),
  }), [canPrintOrderLabels, labelPrintLoading, printedKeys])
  const stablePickOne = useCallback(group => latest.current.pickOne?.(group), [])
  return { stableLabels, stablePickOne }
}

// A tap on a card only opens its detail (`onDetail`): picking and packing stay on the buttons and the scanner.
const ListScreen = ({ picking, coverUrls, styles, labels, onDetail, onRecheck }) => {
  const { board, loading } = picking
  const { width, height } = useWindowDimensions()
  const columns = cardColumns(width, height)
  const { stableLabels, stablePickOne } = useStableActions(labels, picking.pickOne)
  const items = useMemo(() => ({
    [LIST_PENDING]: board.groups.filter(group => !group.complete),
    [LIST_PICKED]: board.groups.filter(group => group.complete),
    [LIST_PACKED]: Array.isArray(picking.packed) ? picking.packed : [],
  }), [board.groups, picking.packed])
  // An empty list is not rendered; the first one with items comes first (the focus).
  const { main, side } = arrangeLists({
    pending: items[LIST_PENDING].length,
    picked: items[LIST_PICKED].length,
    packed: items[LIST_PACKED].length,
  })
  const data = useMemo(
    () => gridRows([main, ...side].filter(Boolean).map(name => ({ name, items: items[name] })), columns),
    [columns, items, main, side.join()],
  )

  if (loading) return <Text style={styles.loadingText}>{pt('loading')}</Text>

  const headings = {
    [LIST_PENDING]: { title: pt('pendingTitle'), hint: pt('scanHint') },
    [LIST_PICKED]: { title: pt('pickedTitle'), hint: pt('labelHint') },
    [LIST_PACKED]: { title: pt('packedListTitle'), hint: '' },
  }

  const card = (name, item) => {
    const shared = { styles, onPress: onDetail, labels: stableLabels }
    if (name === LIST_PACKED) return <PackedCard item={item} coverUrls={coverUrls} onRecheck={onRecheck} {...shared} />
    const coverUrl = coverUrls[normalizeProductId(item.product_id)]
    if (name === LIST_PICKED) return <PickedCard group={item} coverUrl={coverUrl} onRecheck={onRecheck} {...shared} />
    return (
      <PendingCard group={item} groups={board.groups} coverUrl={coverUrl} onPickOne={stablePickOne} saving={picking.saving} {...shared} />
    )
  }

  const renderRow = ({ item: row }) => {
    if (row.title) {
      const { title, hint } = headings[row.name]
      return (
        <View testID={`picking-list-${row.name}`} style={styles.sectionHeader}>
          <Text accessibilityRole="header" style={styles.sectionTitle}>{title}</Text>
          {row.name === main && hint ? <Text style={styles.sectionHint}>{hint}</Text> : null}
        </View>
      )
    }
    return (
      <View style={styles.cardRow}>
        {Array.from({ length: columns }, (_, index) => (
          <View key={row.items[index]?.key || `empty-${index}`} style={styles.cardCell}>
            {row.items[index] ? card(row.name, row.items[index]) : null}
          </View>
        ))}
      </View>
    )
  }

  return (
    <FlatList
      data={data}
      keyExtractor={row => row.key}
      renderItem={renderRow}
      contentContainerStyle={styles.listContent}
      initialNumToRender={6}
      maxToRenderPerBatch={6}
      windowSize={5}
      ListEmptyComponent={(
        <View style={[styles.banner, styles.bannerNeutral]}>
          <Text style={styles.bannerTitleNeutral}>{pt('emptyTitle')}</Text>
          <Text style={styles.bannerText}>{pt('emptyText')}</Text>
        </View>
      )}
    />
  )
}

export default ListScreen
