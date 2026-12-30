import React, { memo, useMemo } from 'react'
import { FlatList, Pressable, Text, View, useWindowDimensions } from 'react-native'

import { normalizeProductId } from '../../orders/marketplace/useProductCoverUrls'
import { buildPackInfo, packBadgeText } from '../../orders/marketplace/labelOrderIds'
import { resolveBrand } from '../../orders/marketplace/channelBrands'
import { formatQuantity } from '../pickingRules'
import { arrangeLists, cardColumns, gridRows, LIST_DELIVERY, LIST_PACKED, LIST_PENDING, LIST_PICKED } from '../pickingLists'
import { pt } from '../pickingTexts'
import { QuantityBadge, Thumb, Variations } from './PickingParts'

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

const PendingCard = memo(({ group, groups, coverUrl, styles, onPress }) => {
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
      </View>
    </Pressable>
  )
})

const PickedCard = memo(({ group, coverUrl, styles, onPress }) => (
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
    </View>
  </Pressable>
))

// One scanned package (one label): one line per product; the label can be printed again while the order is known.
const PackedCard = memo(({ item, coverUrls, styles, onPress }) => (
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
    </View>
  </View>
))

// "Entregas de hoje": one info card per order with the Mercado Livre status (updated by the realtime event).
const DeliveryCard = memo(({ item, styles }) => (
  <View style={[styles.packedCard, styles.card]} testID={`delivery-card-${item.key}`}>
    <View style={styles.packedFooter}>
      <Text style={styles.doneName}>{`${pt('order')} ${item.orderNumber}`}</Text>
      <Text style={styles.doneLabel}>{item.label}</Text>
    </View>
    <Text style={styles.meta}>
      {[item.receiver ? `${pt('recipient')}: ${item.receiver}` : '', [resolveBrand(item.channel).label, item.mode].filter(Boolean).join(' ')].filter(Boolean).join(' · ')}
    </Text>
    {item.products.map((product, index) => (
      <Text key={`${product.name}-${index}`} style={styles.meta}>
        {`${formatQuantity(product.quantity)}x ${product.name}${product.variation ? ` · ${product.variation}` : ''}`}
      </Text>
    ))}
  </View>
))

// A tap on a card only opens its detail (`onDetail`), where the actions are (label, recheck, pick one); the card is info only.
const ListScreen = ({ picking, coverUrls, styles, onDetail }) => {
  const { board, loading } = picking
  const { width, height } = useWindowDimensions()
  const columns = cardColumns(width, height)
  const items = useMemo(() => ({
    [LIST_PENDING]: board.groups.filter(group => !group.complete),
    [LIST_PICKED]: board.groups.filter(group => group.complete),
    [LIST_PACKED]: Array.isArray(picking.packed) ? picking.packed : [],
    [LIST_DELIVERY]: Array.isArray(picking.delivery) ? picking.delivery : [],
  }), [board.groups, picking.packed, picking.delivery])
  // An empty list is not rendered; the first one with items comes first (the focus).
  const { main, side } = arrangeLists({
    pending: items[LIST_PENDING].length,
    picked: items[LIST_PICKED].length,
    packed: items[LIST_PACKED].length,
    delivery: items[LIST_DELIVERY].length,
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
    [LIST_DELIVERY]: { title: pt('deliveryTitle'), hint: pt('deliveryHint') },
  }

  const card = (name, item) => {
    const shared = { styles, onPress: onDetail }
    if (name === LIST_DELIVERY) return <DeliveryCard item={item} styles={styles} />
    if (name === LIST_PACKED) return <PackedCard item={item} coverUrls={coverUrls} {...shared} />
    const coverUrl = coverUrls[normalizeProductId(item.product_id)]
    if (name === LIST_PICKED) return <PickedCard group={item} coverUrl={coverUrl} {...shared} />
    return (
      <PendingCard group={item} groups={board.groups} coverUrl={coverUrl} {...shared} />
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
