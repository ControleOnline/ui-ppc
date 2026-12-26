import React, { useState } from 'react'
import { Linking, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'

import { scannerText } from './scannerTexts'

/**
 * What the operator sees when the camera cannot read (ui-ppc#134): the reason and a way to keep working —
 * try the camera again, open the app settings when the permission was denied, or type the code (same
 * handler as the scanner). `compact` is the small always-on display camera; the modal uses the full one.
 */
const CameraTrouble = ({ reason = 'cameraUnavailable', onRetry, onTypeCode, compact = false, ppcColors }) => {
  const styles = createStyles(ppcColors || {}, compact)
  const [typing, setTyping] = useState(false)
  const [code, setCode] = useState('')
  const permission = reason === 'cameraPermissionDenied' || reason === 'cameraPermissionNeeded'

  const openSettings = () => {
    try {
      Linking.openSettings?.()?.catch?.(() => null)
    } catch {
      // Nothing else to do: the text already says to allow the camera.
    }
  }

  const submit = () => {
    const value = String(code || '').trim()
    if (!value) return
    setCode('')
    setTyping(false)
    onTypeCode?.(value)
  }

  return (
    <View accessibilityRole="alert" style={styles.box}>
      <Text style={styles.text}>{scannerText('message', reason)}</Text>
      {typing ? (
        <View style={styles.row}>
          <TextInput
            accessibilityLabel={scannerText('button', 'typeCode')}
            autoFocus
            onChangeText={setCode}
            onSubmitEditing={submit}
            placeholder={scannerText('message', 'typeCodeHint')}
            placeholderTextColor={ppcColors?.textSecondary}
            returnKeyType="done"
            style={styles.input}
            value={code}
          />
          <Pressable accessibilityRole="button" onPress={submit} style={styles.button}>
            <Text style={styles.buttonText}>{scannerText('button', 'send')}</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.row}>
          {onRetry ? (
            <Pressable accessibilityRole="button" onPress={onRetry} style={styles.button}>
              <Text style={styles.buttonText}>{scannerText('button', 'tryAgain')}</Text>
            </Pressable>
          ) : null}
          {permission && Platform.OS !== 'web' ? (
            <Pressable accessibilityRole="button" onPress={openSettings} style={styles.button}>
              <Text style={styles.buttonText}>{scannerText('button', 'openSettings')}</Text>
            </Pressable>
          ) : null}
          {onTypeCode ? (
            <Pressable accessibilityRole="button" onPress={() => setTyping(true)} style={styles.button}>
              <Text style={styles.buttonText}>{scannerText('button', 'typeCode')}</Text>
            </Pressable>
          ) : null}
        </View>
      )}
    </View>
  )
}

const createStyles = (ppcColors, compact) =>
  StyleSheet.create({
    box: compact
      ? { position: 'absolute', right: 12, bottom: 12, maxWidth: 300, padding: 10, gap: 8, borderRadius: 10, backgroundColor: ppcColors.cardBg, borderWidth: 1, borderColor: ppcColors.border }
      : { flex: 1, padding: 16, gap: 12, alignItems: 'center', justifyContent: 'center' },
    text: { color: compact ? ppcColors.textSecondary : ppcColors.textPrimary, fontSize: compact ? 12 : 15, textAlign: 'center' },
    row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', alignItems: 'center' },
    button: {
      minHeight: compact ? 36 : 44,
      paddingHorizontal: 12,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: ppcColors.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },
    buttonText: { color: ppcColors.accent, fontSize: compact ? 12 : 15, fontWeight: '700' },
    input: {
      minWidth: compact ? 140 : 200,
      minHeight: compact ? 36 : 44,
      paddingHorizontal: 10,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: ppcColors.border,
      color: ppcColors.textPrimary,
      backgroundColor: ppcColors.appBg,
    },
  })

export default CameraTrouble
