import React from 'react'
import { Image, StyleSheet, Text, View } from 'react-native'

import { tint, useDisplayTheme } from '@controleonline/ui-ppc/src/react/theme/displayTheme'
import { formatQuantity } from './productConference'
import { parseVariations } from './productVariations'
import { conferenceText } from './conferenceTexts'

// Every colour comes from the company's display theme (ui-ppc#49).
const resolveColors = ppcColors => ({
  text: ppcColors.textPrimary,
  card: ppcColors.cardBg,
  cardBorder: ppcColors.border,
  chip: ppcColors.cardBgSoft,
  chipBorder: ppcColors.borderSoft,
  photo: ppcColors.cardBg,
  repeatCard: tint(ppcColors.danger, 0.1),
  repeatBorder: ppcColors.danger,
  repeatQuantity: ppcColors.danger,
  picked: ppcColors.onAccent,
  pickedBackground: ppcColors.success,
})

/**
 * One product of the shipment on the TV: large photo on the left, quantity, name and variations
 * (colour swatch, voltage, size) in large blocks on the right. `tone="repeat"` is the red state of a
 * product already separated before. Reusable by the picking screen (separação).
 */
const ProductFocusCard = ({ product, coverUrl = null, tone = 'normal', scale = 1, stacked = false }) => {
  const { ppcColors } = useDisplayTheme()
  if (!product) return null
  const styles = createStyles(scale, stacked, tone === 'repeat', resolveColors(ppcColors))
  const quantity = Number(product.quantity || 0)
  const variations = parseVariations(product.variations || product.variation)
  // Picking done before packing (api-platform-integration#274): picked_quantity >= quantity.
  const picked = quantity > 0 && Number(product.picked_quantity || 0) >= quantity

  return (
    <View style={styles.card}>
      <View style={styles.photo}>
        {coverUrl ? (
          <Image accessibilityLabel={product.name} source={{ uri: coverUrl }} style={styles.photoImage} resizeMode="contain" />
        ) : null}
      </View>
      <View style={styles.details}>
        <View style={styles.quantityRow}>
          <Text style={styles.quantity}>{`${formatQuantity(quantity)}×`}</Text>
          <Text style={styles.unit}>{conferenceText('label', quantity === 1 ? 'unit' : 'units')}</Text>
          {picked ? <Text style={styles.picked}>{`${conferenceText('label', 'picked')} ✓`}</Text> : null}
        </View>
        <Text style={styles.name} numberOfLines={3}>{product.name}</Text>
        {variations.length ? (
          <View style={styles.chips}>
            {variations.map((variation, index) => (
              <View key={`${variation.label}-${variation.value}-${index}`} style={styles.chip}>
                {variation.swatch ? (
                  <View style={[styles.swatch, { backgroundColor: variation.swatch }]} />
                ) : null}
                {variation.label ? <Text style={styles.chipLabel}>{`${variation.label}:`}</Text> : null}
                <Text style={styles.chipValue}>{variation.value}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>
    </View>
  )
}

const createStyles = (scale, stacked, repeat, COLORS) => {
  const s = value => Math.round(value * scale)
  return StyleSheet.create({
    card: {
      flex: 1,
      flexDirection: stacked ? 'column' : 'row',
      gap: s(56),
      padding: s(40),
      borderRadius: s(28),
      borderWidth: repeat ? s(6) : 2,
      borderColor: repeat ? COLORS.repeatBorder : COLORS.cardBorder,
      backgroundColor: repeat ? COLORS.repeatCard : COLORS.card,
      minHeight: 0,
    },
    photo: {
      width: stacked ? '100%' : s(760),
      height: stacked ? s(900) : undefined,
      alignSelf: 'stretch',
      flexShrink: 0,
      borderRadius: s(20),
      backgroundColor: COLORS.photo,
      overflow: 'hidden',
    },
    photoImage: { width: '100%', height: '100%' },
    details: { flex: 1, minWidth: 0, justifyContent: 'center', gap: s(36) },
    quantityRow: { flexDirection: 'row', alignItems: 'baseline', gap: s(24) },
    quantity: {
      fontSize: s(200),
      lineHeight: s(200),
      fontWeight: '800',
      color: repeat ? COLORS.repeatQuantity : COLORS.text,
    },
    unit: { fontSize: s(40), color: COLORS.text },
    picked: {
      fontSize: s(34),
      fontWeight: '700',
      color: COLORS.picked,
      backgroundColor: COLORS.pickedBackground,
      borderRadius: s(12),
      paddingHorizontal: s(16),
      paddingVertical: s(6),
      overflow: 'hidden',
    },
    name: { fontSize: s(72), lineHeight: s(80), fontWeight: '700', color: COLORS.text },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: s(20) },
    chip: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: s(16),
      maxWidth: '100%',
      paddingVertical: s(16),
      paddingHorizontal: s(28),
      borderRadius: s(18),
      borderWidth: 3,
      borderColor: COLORS.chipBorder,
      backgroundColor: COLORS.chip,
    },
    swatch: {
      width: s(64),
      height: s(64),
      borderRadius: s(14),
      borderWidth: 3,
      borderColor: COLORS.text,
    },
    chipLabel: { fontSize: s(42), color: COLORS.text },
    chipValue: { fontSize: s(52), fontWeight: '800', color: COLORS.text },
  })
}

export default ProductFocusCard
