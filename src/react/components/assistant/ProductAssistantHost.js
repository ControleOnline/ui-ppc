import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'

import useAssistantTheme from './useAssistantTheme'
import useProductAssistant from './useProductAssistant'
import ProductAssistantButton from './ProductAssistantButton'
import ProductAssistantSheet from './ProductAssistantSheet'
import { assistantText as at } from './assistantTexts'
import { HIDDEN_KEY, readAssistantValue, writeAssistantValue } from './assistantStorage'

const UNDO_MS = 6000

/**
 * Mount once over every screen of the app (app-community#2141): `<ProductAssistantHost app={APP_TYPE} />`.
 * Renders nothing unless the company enabled the assistant for this app (/product-assistant/settings);
 * the user can hide it only when the company allows (`can_close`), with Desfazer.
 */
const ProductAssistantHost = ({ app, companyId: companyIdProp, facing = 'back' }) => {
  const { theme, currentCompany } = useAssistantTheme()
  const styles = useMemo(() => createStyles(theme), [theme])
  const companyId = companyIdProp || currentCompany?.id
  const assistant = useProductAssistant({ companyId, app, enabled: Boolean(companyId && app) })
  const { settings } = assistant
  const [open, setOpen] = useState(false)
  const [hidden, setHidden] = useState(false)
  const [toast, setToast] = useState(false)
  const timer = useRef(null)

  useEffect(() => {
    let alive = true
    void readAssistantValue(HIDDEN_KEY).then(value => {
      if (alive) setHidden(value === '1')
    })
    return () => {
      alive = false
      clearTimeout(timer.current)
    }
  }, [])

  // A company that stops allowing "close" brings the button back.
  const isHidden = hidden && settings.can_close

  const hide = useCallback(() => {
    setHidden(true)
    setToast(true)
    void writeAssistantValue(HIDDEN_KEY, '1')
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setToast(false), UNDO_MS)
  }, [])

  const undo = useCallback(() => {
    clearTimeout(timer.current)
    setHidden(false)
    setToast(false)
    void writeAssistantValue(HIDDEN_KEY, null)
  }, [])

  if (!settings.enabled) return null

  return (
    <>
      {!isHidden ? (
        <ProductAssistantButton ai={settings.ai} canClose={settings.can_close} onHide={hide} onPress={() => setOpen(true)} />
      ) : null}
      {toast ? (
        <View accessibilityRole="alert" style={styles.toast}>
          <Text style={styles.toastText}>{at('message', 'hidden')}</Text>
          <Pressable accessibilityRole="button" onPress={undo} hitSlop={8}>
            <Text style={styles.undo}>{at('button', 'undo')}</Text>
          </Pressable>
        </View>
      ) : null}
      <ProductAssistantSheet assistant={assistant} facing={facing} onClose={() => setOpen(false)} visible={open} />
    </>
  )
}

const createStyles = theme =>
  StyleSheet.create({
    toast: { position: 'absolute', left: 16, right: 16, bottom: 24, zIndex: 1001, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 10, backgroundColor: theme.cardBg, borderWidth: 1, borderColor: theme.border },
    toastText: { flex: 1, color: theme.textPrimary },
    undo: { color: theme.linkText, fontWeight: '700' },
  })

export default ProductAssistantHost
