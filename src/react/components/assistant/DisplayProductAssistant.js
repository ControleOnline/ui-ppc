import React, { useEffect, useMemo } from 'react'
import { ScrollView, StyleSheet, useWindowDimensions } from 'react-native'

import useAssistantTheme from './useAssistantTheme'
import useProductAssistant from './useProductAssistant'
import ProductAssistantResult from './ProductAssistantResult'

export const DISPLAY_ASSISTANT_APP = 'PPC'
const WIDE = 900

/**
 * The assistant block on the PCP displays (app-community#2141): whenever the display shows a scanned
 * product, the same information as the floating assistant (stock, purchased, suggestion...). Only when
 * the company enabled the assistant for the PCP app; otherwise renders nothing, so the display is as before.
 * Used by Separação (picking) and by both Conferência screens (shipment by products, order conference).
 * `companyId` defaults to the company of the session.
 */
const DisplayProductAssistant = ({ code, companyId: companyIdProp }) => {
  const { theme, currentCompany } = useAssistantTheme()
  const companyId = companyIdProp || currentCompany?.id
  const { width } = useWindowDimensions()
  const styles = useMemo(() => createStyles(theme, width >= WIDE), [theme, width])
  const { settings, result, scan, reset } = useProductAssistant({ companyId, app: DISPLAY_ASSISTANT_APP, enabled: Boolean(companyId) })

  useEffect(() => {
    if (!settings.enabled) return
    if (code) void scan(code)
    else reset()
  }, [code, reset, scan, settings.enabled])

  if (!settings.enabled || !code || result.state === 'idle') return null

  return (
    <ScrollView contentContainerStyle={styles.content} style={styles.panel}>
      <ProductAssistantResult onRetry={() => scan(code)} result={result} settings={settings} />
    </ScrollView>
  )
}

const createStyles = (theme, wide) =>
  StyleSheet.create({
    panel: wide
      ? { width: 380, flexGrow: 0, borderLeftWidth: 1, borderLeftColor: theme.border, backgroundColor: theme.cardBg }
      : { maxHeight: 320, flexGrow: 0, margin: 12, borderRadius: 10, borderWidth: 1, borderColor: theme.border, backgroundColor: theme.cardBg },
    content: { padding: 16 },
  })

export default DisplayProductAssistant
