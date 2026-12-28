import React, { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'

import { useDisplayTheme } from '@controleonline/ui-ppc/src/react/theme/displayTheme'
import { conferenceText } from './conferenceTexts'
import { countWorked, groupTitle, groupWorkedToday } from './workedToday'
import { formatQuantity } from './productConference'

// Brand mark of a channel: its colours and initials (no external image, so it also works offline on the TV).
export const ChannelLogo = ({ brand, size = 36 }) => (
  <View
    accessibilityLabel={brand.label}
    style={{ width: size, height: size, borderRadius: size / 4, backgroundColor: brand.background, alignItems: 'center', justifyContent: 'center' }}
  >
    <Text style={{ color: brand.color, fontWeight: '800', fontSize: Math.round(size * 0.42) }}>{brand.mark}</Text>
  </View>
)

/**
 * What was scanned and packed today, one compact row per channel and delivery type (ui-ppc#22). The
 * products only open on a tap (accordion), to keep the screen short on a tablet.
 */
const WorkedTodayList = ({ rows }) => {
  const { ppcColors } = useDisplayTheme()
  const styles = createStyles(ppcColors)
  const [openKey, setOpenKey] = useState(null)
  const groups = groupWorkedToday(rows)
  if (!groups.length) return null

  return (
    <View accessibilityLabel={conferenceText('title', 'workedToday')} style={styles.wrap}>
      <Text style={styles.title}>{`${conferenceText('title', 'workedToday')} · ${countWorked(groups)}`}</Text>
      {groups.map(group => {
        const open = openKey === group.key
        return (
          <View key={group.key} style={styles.card}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: open }}
              onPress={() => setOpenKey(open ? null : group.key)}
              style={styles.row}
            >
              <ChannelLogo brand={group.brand} />
              <Text numberOfLines={1} style={styles.name}>{groupTitle(group)}</Text>
              <Text style={styles.count}>{group.count}</Text>
              <Text style={styles.chevron}>{open ? '▴' : '▾'}</Text>
            </Pressable>
            {open ? (
              <View style={styles.details}>
                {group.products.map(product => (
                  <Text key={product.key} numberOfLines={2} style={styles.product}>
                    {`${formatQuantity(product.quantity)}× ${product.name}${product.variation ? ` · ${product.variation}` : ''}`}
                  </Text>
                ))}
              </View>
            ) : null}
          </View>
        )
      })}
    </View>
  )
}

const createStyles = ppcColors => StyleSheet.create({
  wrap: { gap: 8, width: '100%', maxWidth: 720, alignSelf: 'center' },
  title: { fontSize: 16, fontWeight: '700', color: ppcColors.textSecondary },
  card: { backgroundColor: ppcColors.cardBg, borderWidth: 1, borderColor: ppcColors.border, borderRadius: 12, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, paddingHorizontal: 12, minHeight: 52 },
  name: { flex: 1, fontSize: 17, fontWeight: '600', color: ppcColors.textPrimary },
  count: { fontSize: 22, fontWeight: '800', color: ppcColors.textPrimary },
  chevron: { fontSize: 14, color: ppcColors.textSecondary, width: 16, textAlign: 'center' },
  details: { paddingHorizontal: 12, paddingBottom: 10, gap: 4, borderTopWidth: 1, borderTopColor: ppcColors.borderSoft },
  product: { fontSize: 15, color: ppcColors.textPrimary, paddingTop: 6 },
})

export default WorkedTodayList
