import React, { useMemo } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { MaterialCommunityIcons } from '@expo/vector-icons'

import { useDisplayTheme } from '../theme/displayTheme'

/**
 * Small, discreet icon button for the top of the display screens (printer, camera), app-community#2057.
 * `badge` shows a small count in the corner (e.g. labels not printed yet).
 */
const HeaderIconButton = ({ icon, label, onPress, badge = null, active = false, disabled = false }) => {
  const { ppcColors } = useDisplayTheme()
  const styles = useMemo(() => createStyles(ppcColors), [ppcColors])
  const showBadge = badge !== null && badge !== undefined && Number(badge) > 0

  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ disabled, selected: active }}
      disabled={disabled}
      hitSlop={6}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        active && styles.buttonActive,
        (pressed || disabled) && styles.buttonDim,
      ]}
    >
      <MaterialCommunityIcons
        name={icon}
        size={20}
        color={active ? ppcColors.accent : ppcColors.textSecondary}
      />
      {showBadge ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{Number(badge) > 99 ? '99+' : String(badge)}</Text>
        </View>
      ) : null}
    </Pressable>
  )
}

const createStyles = ppcColors =>
  StyleSheet.create({
    button: {
      width: 36,
      height: 36,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: ppcColors.border,
      backgroundColor: ppcColors.cardBg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    buttonActive: {
      borderColor: ppcColors.accent,
    },
    buttonDim: {
      opacity: 0.6,
    },
    badge: {
      position: 'absolute',
      top: -6,
      right: -6,
      minWidth: 18,
      height: 18,
      paddingHorizontal: 4,
      borderRadius: 9,
      backgroundColor: ppcColors.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },
    badgeText: {
      color: ppcColors.onAccent,
      fontSize: 11,
      fontWeight: '700',
    },
  })

export default HeaderIconButton
