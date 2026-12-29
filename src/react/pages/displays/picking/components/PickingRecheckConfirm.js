import React from 'react'
import { Modal, Pressable, Text, View } from 'react-native'

import HiddenScannerInput from '../../orders/HiddenScannerInput'
import { pt } from '../pickingTexts'

/** Confirmation of "Reconferir": nothing changes until the operator confirms; a scan closes it. */
const RecheckConfirm = ({ recheck, styles, onScan }) => (
  <Modal animationType="fade" transparent visible onRequestClose={recheck.cancel}>
    <View style={styles.modalBackdrop}>
      <HiddenScannerInput onScan={onScan} />
      <Pressable accessibilityLabel={pt('recheckCancel')} onPress={recheck.cancel} style={styles.modalDismissArea} />
      <View accessibilityViewIsModal style={styles.alertCard}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>{pt('recheckTitle')}</Text>
        <Text style={styles.rowName}>{recheck.target.name}</Text>
        <Text style={styles.alertText}>{pt(recheck.target.orderId ? 'recheckPackageText' : 'recheckPickedText')}</Text>
        <View style={styles.footerActions}>
          <Pressable accessibilityRole="button" onPress={recheck.cancel} style={styles.secondaryButton}>
            <Text style={styles.secondaryButtonText}>{pt('recheckCancel')}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ busy: recheck.saving }}
            disabled={recheck.saving}
            onPress={recheck.confirm}
            style={[styles.primaryButton, recheck.saving && styles.disabled]}
          >
            <Text style={styles.primaryButtonText}>{pt('recheckConfirm')}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  </Modal>
)

export default RecheckConfirm
