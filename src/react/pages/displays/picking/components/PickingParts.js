import React from 'react'
import { Image, Pressable, Text, View } from 'react-native'

import { formatQuantity, quantityTone, swatchOf } from '../pickingRules'
import { pt } from '../pickingTexts'

// Shared building blocks of the picking screens (photo + variation chips).

export const Variations = ({ group, styles, big = false }) => {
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

// photoStyle lets a screen cap the big photo (e.g. the phone lookup) without touching the pick screen.
export const Thumb = ({ group, coverUrl, styles, big = false, photoStyle = null, initialStyle = null }) => (
  <View style={[big ? styles.productPhoto : styles.thumb, photoStyle]}>
    {coverUrl ? (
      <Image
        accessibilityLabel={group.name}
        source={{ uri: coverUrl }}
        style={big ? styles.productPhotoImage : styles.thumbImage}
        resizeMode={big ? 'contain' : 'cover'}
        // Android decodes the photo at the size shown, not at the original one (tablet memory).
        resizeMethod="resize"
      />
    ) : (
      <Text style={[big ? styles.productInitial : styles.thumbInitial, initialStyle]}>{String(group.name || '?').charAt(0).toUpperCase()}</Text>
    )}
  </View>
)

/**
 * Top bar of a picking screen (ui-ppc#147): title on the left and "✕ Fechar" on the right, always on screen,
 * so a scanned or tapped product is closed at once and the list comes back. `leading` = small photo.
 */
export const ScreenBar = ({ title, subtitle = '', onClose, styles, leading = null }) => (
  <View style={styles.screenBar}>
    {leading}
    <View style={styles.screenBarText}>
      <Text accessibilityRole="header" numberOfLines={2} style={styles.screenBarTitle}>{title}</Text>
      {subtitle ? <Text numberOfLines={2} style={styles.meta}>{subtitle}</Text> : null}
    </View>
    <Pressable
      accessibilityLabel={pt('closeScreen')}
      accessibilityRole="button"
      hitSlop={8}
      onPress={onClose}
      style={styles.closeButton}
    >
      <Text style={styles.closeButtonText}>{`✕ ${pt('closeScreen')}`}</Text>
    </Pressable>
  </View>
)

/** Quantity of an item, big, on the left of its row: black for one unit, red highlight above that (ui-ppc#188). */
export const QuantityBadge = ({ quantity, styles }) => {
  const alert = quantityTone(quantity) === 'alert'
  return (
    <View accessibilityLabel={`${formatQuantity(quantity)} ${pt('units')}`} style={[styles.qtyBadge, alert && styles.qtyBadgeAlert]}>
      <Text style={[styles.qtyText, alert && styles.qtyTextAlert]}>{formatQuantity(quantity)}</Text>
    </View>
  )
}

// Stock of the product (ui-ppc#147): own warehouses and Full, read from the product assistant scan.
export const StockCard = ({ stock, styles }) => {
  const value = stock.state === 'ready' ? stock.stock : null
  const placeholder = stock.state === 'loading' ? '…' : '—'
  return (
    <View style={styles.stockCard}>
      <View style={styles.statGrid}>
        <View style={styles.stat}>
          <Text style={styles.statLabel}>{pt('stockOwn')}</Text>
          <Text style={styles.statValueSmall}>{value ? formatQuantity(value.own) : placeholder}</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statLabel}>{pt('stockFull')}</Text>
          <Text style={styles.statValueSmall}>{value && value.full !== null ? formatQuantity(value.full) : (value ? '—' : placeholder)}</Text>
        </View>
      </View>
      {value && value.warehouses.length > 1 ? value.warehouses.map(warehouse => (
        <View key={warehouse.id || warehouse.name} style={styles.resultRow}>
          <Text style={[styles.doneName, { flex: 1 }]}>{warehouse.name || '—'}</Text>
          <Text style={styles.rowCountNumberSmall}>{formatQuantity(warehouse.available)}</Text>
        </View>
      )) : null}
      {stock.state === 'error' ? <Text style={styles.meta}>{pt('stockUnavailable')}</Text> : null}
    </View>
  )
}
