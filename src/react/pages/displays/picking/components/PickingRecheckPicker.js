import React from 'react'
import { FlatList, Modal, Pressable, Text, View } from 'react-native'

import HiddenScannerInput from '../../orders/HiddenScannerInput'
import { pt } from '../pickingTexts'
import useModalInsetPadding from '@controleonline/ui-ppc/src/react/utils/useModalInsetPadding'
import { ScreenBar } from './PickingParts'

/** Header "Reconferir": choose what goes back; the confirmation still comes after the choice. */
const RecheckPicker = ({ choices, styles, onChoose, onClose, onScan }) => {
  const insetPadding = useModalInsetPadding()
  return (
    <Modal animationType="fade" transparent visible onRequestClose={onClose}>
      <View style={[styles.modalBackdrop, insetPadding]}>
        <HiddenScannerInput onScan={onScan} />
        <Pressable accessibilityLabel={pt('closeScreen')} onPress={onClose} style={styles.modalDismissArea} />
        <View accessibilityViewIsModal style={styles.detailCard}>
          <ScreenBar title={pt('recheck')} subtitle={pt('recheckChoose')} onClose={onClose} styles={styles} />
          <FlatList
            style={styles.detailScroll}
            contentContainerStyle={styles.productBody}
            data={choices}
            keyExtractor={choice => choice.id}
            ListEmptyComponent={<Text style={styles.alertText}>{pt('recheckNothing')}</Text>}
            renderItem={({ item }) => (
              <Pressable accessibilityRole="button" onPress={() => onChoose(item.target)} style={styles.resultRow}>
                <Text style={[styles.rowName, { flex: 1 }]}>{item.target.name}</Text>
                <Text style={styles.meta}>{[pt(item.packed ? 'packedOne' : 'picked'), item.code].filter(Boolean).join(' · ')}</Text>
              </Pressable>
            )}
          />
        </View>
      </View>
    </Modal>
  )
}

export default RecheckPicker
