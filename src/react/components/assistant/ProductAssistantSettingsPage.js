import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native'
import { useStore } from '@store'

import useAssistantTheme from './useAssistantTheme'
import { fetchAssistantSettings, saveAssistantSettings } from './assistantApi'
import { ASSISTANT_APPS, ASSISTANT_ITEMS, DEFAULT_SETTINGS, mergeSettings, settingsPayload } from './assistantRules'
import { assistantText as at } from './assistantTexts'

const Chip = ({ active, label, onPress, styles }) => (
  <Pressable accessibilityRole="button" accessibilityState={{ selected: active }} onPress={onPress} style={[styles.chip, active && styles.chipActive]}>
    <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
  </Pressable>
)

const Toggle = ({ label, hint, value, onChange, styles, theme }) => (
  <View style={styles.toggleRow}>
    <View style={{ flex: 1 }}>
      <Text style={styles.toggleLabel}>{label}</Text>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
    <Switch accessibilityLabel={label} onValueChange={onChange} thumbColor={theme.cardBg} trackColor={{ false: theme.border, true: theme.accent }} value={value} />
  </View>
)

/**
 * "Assistente de produto" settings (app-community#2141): per company + app, off by default. Every item is
 * on by default and goes to Resumo or Detalhes. Saved with PUT /product-assistant/settings.
 */
const ProductAssistantSettingsPage = ({ route }) => {
  const { theme, currentCompany } = useAssistantTheme()
  const styles = useMemo(() => createStyles(theme), [theme])
  const companies = useStore('people')?.getters?.companies
  const companyList = Array.isArray(companies) && companies.length ? companies : currentCompany ? [currentCompany] : []
  const [companyId, setCompanyId] = useState(currentCompany?.id || null)
  const [app, setApp] = useState(route?.params?.app || ASSISTANT_APPS[0].value)
  const [settings, setSettings] = useState(() => mergeSettings(DEFAULT_SETTINGS))
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState(null)

  useEffect(() => {
    if (!companyId && currentCompany?.id) setCompanyId(currentCompany.id)
  }, [companyId, currentCompany?.id])

  useEffect(() => {
    if (!companyId) return undefined
    let alive = true
    setLoading(true)
    setMessage(null)
    Promise.resolve(fetchAssistantSettings(companyId, app))
      .then(data => alive && setSettings(mergeSettings({ ...data, app })))
      .catch(() => alive && setSettings(mergeSettings({ ...DEFAULT_SETTINGS, app })))
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
  }, [app, companyId])

  const update = useCallback(changes => setSettings(current => ({ ...current, ...changes })), [])
  const updateItem = useCallback((key, changes) => setSettings(current => ({
    ...current,
    items: { ...current.items, [key]: { ...current.items[key], ...changes } },
  })), [])

  const save = useCallback(async () => {
    setSaving(true)
    setMessage(null)
    try {
      const data = await saveAssistantSettings(settingsPayload(companyId, { ...settings, app }))
      setSettings(mergeSettings({ ...data, app }))
      setMessage({ tone: 'success', text: at('message', 'saved') })
    } catch {
      setMessage({ tone: 'danger', text: at('message', 'saveError') })
    } finally {
      setSaving(false)
    }
  }, [app, companyId, settings])

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Text accessibilityRole="header" style={styles.title}>{at('title', 'settings')}</Text>
      <Text style={styles.label}>{at('label', 'company')}</Text>
      <View style={styles.chips}>
        {companyList.map(company => (
          <Chip key={company.id} active={String(company.id) === String(companyId)} label={company.alias || company.name} onPress={() => setCompanyId(company.id)} styles={styles} />
        ))}
      </View>
      <Text style={styles.label}>{at('label', 'app')}</Text>
      <View style={styles.chips}>
        {ASSISTANT_APPS.map(option => (
          <Chip key={option.value} active={option.value === app} label={option.label} onPress={() => setApp(option.value)} styles={styles} />
        ))}
      </View>
      {loading ? <ActivityIndicator color={theme.accent} /> : (
        <View style={styles.card}>
          <Toggle label={at('label', 'showButton')} onChange={value => update({ enabled: value })} styles={styles} theme={theme} value={settings.enabled} />
          <Toggle label={at('label', 'canClose')} onChange={value => update({ can_close: value })} styles={styles} theme={theme} value={settings.can_close} />
          <Toggle hint={at('label', 'overlayHint')} label={at('label', 'overlay')} onChange={value => update({ overlay: value })} styles={styles} theme={theme} value={settings.overlay} />
          <Text style={[styles.label, { marginTop: 8 }]}>{at('title', 'whatShows')}</Text>
          {ASSISTANT_ITEMS.map(key => (
            <View key={key} style={styles.itemRow}>
              <View style={{ flex: 1 }}>
                <Toggle label={at('label', key)} onChange={value => updateItem(key, { enabled: value })} styles={styles} theme={theme} value={settings.items[key].enabled} />
              </View>
              <View style={styles.chips}>
                {['summary', 'details'].map(tab => (
                  <Chip key={tab} active={settings.items[key].tab === tab} label={at('label', tab === 'summary' ? 'tabSummary' : 'tabDetails')} onPress={() => updateItem(key, { tab })} styles={styles} />
                ))}
              </View>
            </View>
          ))}
        </View>
      )}
      {message ? <Text accessibilityRole="alert" style={[styles.message, message.tone === 'danger' && { color: theme.danger }]}>{message.text}</Text> : null}
      <Pressable accessibilityRole="button" disabled={saving || loading || !companyId} onPress={save} style={[styles.primary, (saving || loading) && { opacity: 0.6 }]}>
        {saving ? <ActivityIndicator color={theme.buttonText} /> : <Text style={styles.primaryText}>{at('button', 'save')}</Text>}
      </Pressable>
    </ScrollView>
  )
}

const createStyles = theme =>
  StyleSheet.create({
    page: { padding: 16, gap: 10, backgroundColor: theme.appBg, flexGrow: 1 },
    title: { color: theme.textPrimary, fontSize: 20, fontWeight: '700' },
    label: { color: theme.textSecondary, fontWeight: '600' },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, borderWidth: 1, borderColor: theme.border, backgroundColor: theme.cardBg },
    chipActive: { borderColor: theme.accent },
    chipText: { color: theme.textSecondary },
    chipTextActive: { color: theme.accent, fontWeight: '700' },
    card: { padding: 12, borderRadius: 10, borderWidth: 1, borderColor: theme.border, backgroundColor: theme.cardBg, gap: 8 },
    toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 },
    toggleLabel: { color: theme.textPrimary },
    hint: { color: theme.textSecondary, fontSize: 12 },
    itemRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, borderTopWidth: 1, borderTopColor: theme.border, paddingTop: 8 },
    message: { color: theme.success },
    primary: { paddingVertical: 14, borderRadius: 10, backgroundColor: theme.buttonBg, alignItems: 'center' },
    primaryText: { color: theme.buttonText, fontWeight: '700', fontSize: 15 },
  })

export default ProductAssistantSettingsPage
