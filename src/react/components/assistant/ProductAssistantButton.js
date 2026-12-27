import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Animated, PanResponder, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native'
import { MaterialCommunityIcons } from '@expo/vector-icons'

import useAssistantTheme from './useAssistantTheme'
import AiAvatar from './AiAvatar'
import { assistantText as at } from './assistantTexts'
import { clampOffset, isOverCloseTarget } from './assistantRules'
import { POSITION_KEY, readAssistantValue, writeAssistantValue } from './assistantStorage'

export const BUTTON_SIZE = 62
const DRAG_THRESHOLD = 6

/**
 * Floating button of the product assistant (app-community#2141): photo of the company AI on the right
 * edge, dragged up and down (position kept on the device), never leaves the screen. Only when the company
 * lets the user close it (`canClose`) a × shows at the bottom while dragging; dropping there calls onHide.
 */
const ProductAssistantButton = ({ ai, canClose = false, onPress, onHide }) => {
  const { theme } = useAssistantTheme()
  const { height } = useWindowDimensions()
  const styles = useMemo(() => createStyles(theme), [theme])
  const initial = clampOffset(height * 0.6, { height, size: BUTTON_SIZE })
  const offset = useRef(new Animated.Value(initial)).current
  const current = useRef(initial)
  const start = useRef(initial)
  const [dragging, setDragging] = useState(false)
  const [overClose, setOverClose] = useState(false)

  useEffect(() => {
    let alive = true
    void readAssistantValue(POSITION_KEY).then(saved => {
      if (!alive || saved === null) return
      const next = clampOffset(Number(saved), { height, size: BUTTON_SIZE })
      current.current = next
      offset.setValue(next)
    })
    return () => {
      alive = false
    }
  }, [height, offset])

  const responder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => false,
    onMoveShouldSetPanResponder: (_event, gesture) => Math.abs(gesture.dy) > DRAG_THRESHOLD,
    onPanResponderGrant: () => {
      start.current = current.current
      setDragging(true)
    },
    onPanResponderMove: (_event, gesture) => {
      const free = start.current + gesture.dy
      const next = clampOffset(free, { height, size: BUTTON_SIZE, bottom: canClose ? 8 : 24 })
      current.current = next
      offset.setValue(next)
      setOverClose(canClose && isOverCloseTarget(next, { height, size: BUTTON_SIZE }))
    },
    onPanResponderRelease: () => {
      setDragging(false)
      setOverClose(false)
      if (canClose && isOverCloseTarget(current.current, { height, size: BUTTON_SIZE })) {
        const back = clampOffset(start.current, { height, size: BUTTON_SIZE })
        current.current = back
        offset.setValue(back)
        onHide?.()
        return
      }
      const settled = clampOffset(current.current, { height, size: BUTTON_SIZE })
      current.current = settled
      offset.setValue(settled)
      void writeAssistantValue(POSITION_KEY, Math.round(settled))
    },
    onPanResponderTerminate: () => {
      setDragging(false)
      setOverClose(false)
    },
  }), [canClose, height, offset, onHide])

  return (
    <>
      {dragging && canClose ? (
        <View pointerEvents="none" style={styles.closeZone}>
          <View style={[styles.closeTarget, overClose && styles.closeTargetActive]}>
            <MaterialCommunityIcons color={overClose ? theme.buttonText : theme.textPrimary} name="close" size={28} />
          </View>
          <Text style={styles.closeHint}>{at('message', 'dragToClose')}</Text>
        </View>
      ) : null}
      <Animated.View {...responder.panHandlers} style={[styles.floating, { transform: [{ translateY: offset }] }]}>
        <Pressable
          accessibilityLabel={at('button', 'openScanner')}
          accessibilityRole="button"
          onPress={onPress}
          style={({ pressed }) => [styles.button, pressed && { opacity: 0.85 }]}
        >
          <AiAvatar ai={ai} borderWidth={3} size={BUTTON_SIZE} />
        </Pressable>
      </Animated.View>
    </>
  )
}

const createStyles = theme =>
  StyleSheet.create({
    floating: { position: 'absolute', top: 0, right: 12, zIndex: 1000, elevation: 12 },
    button: { width: BUTTON_SIZE, height: BUTTON_SIZE, borderRadius: BUTTON_SIZE / 2, shadowColor: theme.shadow, shadowOpacity: 0.25, shadowRadius: 8, shadowOffset: { width: 0, height: 3 } },
    closeZone: { position: 'absolute', left: 0, right: 0, bottom: 16, alignItems: 'center', gap: 6, zIndex: 999 },
    closeTarget: { width: 56, height: 56, borderRadius: 28, borderWidth: 2, borderColor: theme.border, backgroundColor: theme.cardBg, alignItems: 'center', justifyContent: 'center' },
    closeTargetActive: { backgroundColor: theme.danger, borderColor: theme.danger },
    closeHint: { color: theme.textPrimary, backgroundColor: theme.cardBg, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, fontSize: 12 },
  })

export default ProductAssistantButton
