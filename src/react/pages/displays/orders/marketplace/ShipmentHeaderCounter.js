import React, { useMemo, useState } from 'react'
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native'

import { tint, useDisplayTheme } from '../../../../theme/displayTheme'
import { useMarketplaceStyles } from './marketplaceShipments.styles'
import { labelPanelText as t } from './labelPanelTexts'
import {
  COUNTER_STATE_EMPTY,
  COUNTER_STATE_ERROR,
  COUNTER_STATE_LOADING,
  resolveShipmentCounter,
} from './shipmentCounter'

/** "?" notice that explains what the header number counts (ui-ppc#72). */
const CounterHelpModal = ({ visible, onClose }) => {
  const { styles } = useMarketplaceStyles()
  if (!visible) return null
  return (
    <Modal animationType="fade" onRequestClose={onClose} transparent visible>
      <View style={styles.modalBackdrop}>
        <Pressable accessibilityLabel={t('button', 'understood')} onPress={onClose} style={styles.modalDismissArea} />
        <View accessibilityViewIsModal style={[styles.printPanel, styles.printModalCard]}>
          <Text style={styles.title}>{t('button', 'counterHelpLabel')}</Text>
          <Text style={styles.emptyNoticeText}>{t('message', 'counterHelp')}</Text>
          <View style={styles.actionsRow}>
            <Pressable accessibilityRole="button" onPress={onClose} style={styles.secondaryButton}>
              <Text style={styles.secondaryButtonText}>{t('button', 'understood')}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  )
}

/**
 * Header counter of the product conference (ui-ppc#72): "N envios para embalar" from the same summary the
 * labels modal uses, "Nada para embalar" in green with zero, a skeleton while loading and "—" on error.
 */
const ShipmentHeaderCounter = ({ shipments }) => {
  const { ppcColors } = useDisplayTheme()
  const styles = useMemo(() => createStyles(ppcColors), [ppcColors])
  const [helpOpen, setHelpOpen] = useState(false)
  const counter = resolveShipmentCounter({ summary: shipments.summary, status: shipments.summaryStatus })
  const empty = counter.state === COUNTER_STATE_EMPTY
  const loading = counter.state === COUNTER_STATE_LOADING

  return (
    <View style={styles.row}>
      {empty ? null : (
        <View style={[styles.bubble, counter.state === COUNTER_STATE_ERROR && styles.bubbleMuted]}>
          {loading ? <View style={styles.skeleton} /> : <Text style={styles.bubbleText}>{String(counter.value)}</Text>}
        </View>
      )}
      <Text numberOfLines={1} style={[styles.label, empty && styles.labelEmpty]}>
        {t('label', counter.labelKey)}
      </Text>
      <Pressable
        accessibilityLabel={t('button', 'counterHelpLabel')}
        accessibilityRole="button"
        hitSlop={10}
        onPress={() => setHelpOpen(true)}
        style={styles.help}
      >
        <Text style={styles.helpText}>?</Text>
      </Pressable>
      <CounterHelpModal visible={helpOpen} onClose={() => setHelpOpen(false)} />
    </View>
  )
}

/** Notice above the conference when the count could not be refreshed; scanning keeps working. */
export const ShipmentCounterErrorNotice = ({ shipments }) => {
  const { ppcColors } = useDisplayTheme()
  const styles = useMemo(() => createStyles(ppcColors), [ppcColors])
  const counter = resolveShipmentCounter({ summary: shipments.summary, status: shipments.summaryStatus })
  if (counter.state !== COUNTER_STATE_ERROR) return null

  return (
    <View accessibilityRole="alert" style={styles.notice}>
      <Text style={styles.noticeText}>{t('message', 'unableRefreshShipments')}</Text>
      <Pressable accessibilityRole="button" onPress={shipments.retrySummary} style={styles.noticeButton}>
        <Text style={styles.noticeButtonText}>{t('button', 'tryAgain')}</Text>
      </Pressable>
    </View>
  )
}

const createStyles = ppcColors =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      minWidth: 0,
      flexShrink: 1,
    },
    bubble: {
      minWidth: 30,
      height: 26,
      paddingHorizontal: 9,
      borderRadius: 999,
      backgroundColor: ppcColors.accentInfo,
      borderWidth: 1,
      borderColor: tint(ppcColors.accentInfo, 0.55),
      alignItems: 'center',
      justifyContent: 'center',
    },
    bubbleMuted: {
      backgroundColor: ppcColors.textSecondary,
      borderColor: ppcColors.border,
    },
    bubbleText: {
      color: ppcColors.onAccent,
      fontSize: 13,
      lineHeight: 16,
      fontWeight: '900',
    },
    skeleton: {
      width: 14,
      height: 8,
      borderRadius: 999,
      backgroundColor: tint(ppcColors.onAccent, 0.45),
    },
    label: {
      color: ppcColors.textSecondary,
      fontSize: 13,
      fontWeight: '700',
      flexShrink: 1,
    },
    labelEmpty: {
      color: ppcColors.success,
    },
    // 24 px circle with a 10 px hitSlop: 44 px touch target.
    help: {
      width: 24,
      height: 24,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: ppcColors.border,
      backgroundColor: ppcColors.cardBg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    helpText: {
      color: ppcColors.textSecondary,
      fontSize: 13,
      fontWeight: '900',
    },
    notice: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: 8,
      marginHorizontal: 12,
      marginTop: 8,
      padding: 12,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: ppcColors.warning,
      backgroundColor: ppcColors.cardBg,
    },
    noticeText: {
      flex: 1,
      minWidth: 180,
      color: ppcColors.textPrimary,
      fontSize: 14,
    },
    noticeButton: {
      minHeight: 44,
      paddingHorizontal: 14,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: ppcColors.border,
      backgroundColor: ppcColors.cardBg,
      justifyContent: 'center',
    },
    noticeButtonText: {
      color: ppcColors.textPrimary,
      fontWeight: '700',
      fontSize: 14,
    },
  })

export default ShipmentHeaderCounter
