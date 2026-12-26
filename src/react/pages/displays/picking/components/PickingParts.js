import React from 'react'
import { Image, Text, View } from 'react-native'

import { swatchOf } from '../pickingRules'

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
      />
    ) : (
      <Text style={[big ? styles.productInitial : styles.thumbInitial, initialStyle]}>{String(group.name || '?').charAt(0).toUpperCase()}</Text>
    )}
  </View>
)
