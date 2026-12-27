import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native'
import { MaterialCommunityIcons } from '@expo/vector-icons'

import CameraScanModal, { resolveCameraMode } from '../scanner/CameraScanModal'
import { hasVideoInput } from '../scanner/cameraSupport'
import { scannerText } from '../scanner/scannerTexts'
import useAssistantTheme from './useAssistantTheme'
import AiAvatar from './AiAvatar'
import ProductAssistantResult from './ProductAssistantResult'
import { assistantText as at } from './assistantTexts'

const DESKTOP_WIDTH = 900

const useCameraAvailable = () => {
  const [available, setAvailable] = useState(() => Platform.OS !== 'web' && Boolean(resolveCameraMode()))
  useEffect(() => {
    if (Platform.OS !== 'web' || !resolveCameraMode()) return undefined
    let alive = true
    void hasVideoInput().then(result => {
      if (alive) setAvailable(result)
    })
    return () => {
      alive = false
    }
  }, [])
  return available
}

/**
 * The assistant opened from the floating button (app-community#2141): sheet on the phone, side panel on
 * the computer. Opens straight on the camera (same reader as the displays, ui-ppc#19/#74/#134); the code
 * field is always there (also serves a USB reader). Header = name and photo of the company AI.
 */
const ProductAssistantSheet = ({ visible, onClose, assistant, facing = 'back' }) => {
  const { theme } = useAssistantTheme()
  const { width } = useWindowDimensions()
  const desktop = width >= DESKTOP_WIDTH
  const styles = useMemo(() => createStyles(theme, desktop), [desktop, theme])
  const cameraAvailable = useCameraAvailable()
  const [cameraOpen, setCameraOpen] = useState(false)
  const [code, setCode] = useState('')
  const { settings, result, scan, reset } = assistant

  useEffect(() => {
    if (!visible) return
    reset()
    setCode('')
    setCameraOpen(cameraAvailable)
  }, [cameraAvailable, reset, visible])

  const submit = useCallback(value => {
    const next = String(value || '').trim()
    if (!next) return
    setCode('')
    void scan(next)
  }, [scan])

  const scanAnother = useCallback(() => {
    reset()
    if (cameraAvailable) setCameraOpen(true)
  }, [cameraAvailable, reset])

  const close = useCallback(() => {
    setCameraOpen(false)
    onClose?.()
  }, [onClose])

  if (!visible) return null

  return (
    <Modal animationType={desktop ? 'fade' : 'slide'} onRequestClose={close} transparent visible={visible}>
      <View style={styles.overlay}>
        <Pressable accessibilityLabel={at('button', 'close')} onPress={close} style={StyleSheet.absoluteFill} />
        <View style={styles.sheet}>
          <View style={styles.header}>
            <AiAvatar ai={settings.ai} size={36} />
            <View style={{ flex: 1 }}>
              <Text style={styles.headerTitle} numberOfLines={1}>{settings.ai.name || at('title', 'assistant')}</Text>
              <Text style={styles.headerSubtitle}>{at('title', 'settings')}</Text>
            </View>
            {cameraAvailable ? (
              <Pressable accessibilityLabel={scannerText('title', 'scanWithCamera')} accessibilityRole="button" hitSlop={8} onPress={() => setCameraOpen(true)} style={styles.iconButton}>
                <MaterialCommunityIcons color={theme.textSecondary} name="camera-outline" size={22} />
              </Pressable>
            ) : null}
            <Pressable accessibilityLabel={at('button', 'close')} accessibilityRole="button" hitSlop={8} onPress={close} style={styles.iconButton}>
              <MaterialCommunityIcons color={theme.textSecondary} name="close" size={22} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
            {result.state === 'idle' ? (
              <View style={styles.codeRow}>
                <TextInput
                  accessibilityLabel={at('message', 'typeCode')}
                  autoCapitalize="none"
                  autoFocus={!cameraAvailable}
                  onChangeText={setCode}
                  onSubmitEditing={() => submit(code)}
                  placeholder={at('message', 'typeCode')}
                  placeholderTextColor={theme.textSecondary}
                  returnKeyType="search"
                  style={styles.input}
                  value={code}
                />
                <Pressable accessibilityRole="button" onPress={() => submit(code)} style={styles.searchButton}>
                  <Text style={styles.searchButtonText}>{at('button', 'search')}</Text>
                </Pressable>
              </View>
            ) : null}
            <ProductAssistantResult
              onRetry={() => submit(result.code)}
              onScanAnother={scanAnother}
              onSubmitCode={submit}
              result={result}
              settings={settings}
            />
          </ScrollView>
        </View>
      </View>
      {cameraOpen ? (
        <CameraScanModal facing={facing} onClose={() => setCameraOpen(false)} onScan={submit} visible={cameraOpen} />
      ) : null}
    </Modal>
  )
}

const createStyles = (theme, desktop) =>
  StyleSheet.create({
    overlay: { flex: 1, backgroundColor: theme.overlay, justifyContent: desktop ? 'flex-start' : 'flex-end', alignItems: desktop ? 'flex-end' : 'stretch' },
    sheet: desktop
      ? { width: 420, height: '100%', backgroundColor: theme.modalBg, borderLeftWidth: 1, borderLeftColor: theme.border }
      : { maxHeight: '92%', backgroundColor: theme.modalBg, borderTopLeftRadius: 16, borderTopRightRadius: 16 },
    header: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 16, borderBottomWidth: 1, borderBottomColor: theme.border },
    headerTitle: { color: theme.textPrimary, fontSize: 16, fontWeight: '700' },
    headerSubtitle: { color: theme.textSecondary, fontSize: 12 },
    iconButton: { width: 36, height: 36, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
    body: { padding: 16, gap: 12 },
    codeRow: { flexDirection: 'row', gap: 8 },
    input: { flex: 1, borderWidth: 1, borderColor: theme.inputBorder, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, color: theme.textPrimary },
    searchButton: { paddingHorizontal: 14, borderRadius: 8, backgroundColor: theme.buttonBg, justifyContent: 'center' },
    searchButtonText: { color: theme.buttonText, fontWeight: '700' },
  })

export default ProductAssistantSheet
