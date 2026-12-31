import React, { useEffect, useMemo, useState } from 'react'
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native'

import { searchGroups } from '../pickingRules'
import { pt } from '../pickingTexts'
import useModalInsetPadding from '@controleonline/ui-ppc/src/react/utils/useModalInsetPadding'

// Manual search by SKU or name (magnifier next to the camera, ui-ppc#71).
const SearchModal = ({ picking, styles }) => {
  const [query, setQuery] = useState('')
  const open = Boolean(picking.search)
  const insetPadding = useModalInsetPadding()
  const results = useMemo(() => searchGroups(picking.board.groups, query).slice(0, 8), [picking.board.groups, query])
  useEffect(() => {
    if (!open) setQuery('')
  }, [open])
  if (!open) return null
  const code = picking.search?.code

  return (
    <Modal animationType="fade" transparent visible onRequestClose={picking.closeSearch}>
      <View style={[styles.modalBackdrop, insetPadding]}>
        <Pressable accessibilityLabel={pt('back')} onPress={picking.closeSearch} style={styles.modalDismissArea} />
        <View accessibilityViewIsModal style={styles.searchCard}>
          <Text style={styles.sectionTitle}>{pt('searchLabel')}</Text>
          {code ? <Text style={styles.meta}>{`${pt('linkCodeHint')} ${code}`}</Text> : null}
          <TextInput
            accessibilityLabel={pt('searchLabel')}
            autoFocus
            placeholder={pt('searchPlaceholder')}
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={() => {
              // A code typed or scanned into the field is a new scan.
              if (/^\d{8,}$/.test(query.trim())) {
                picking.closeSearch()
                picking.handleScan(query)
              }
            }}
            style={styles.searchInput}
          />
          <ScrollView style={{ maxHeight: 360 }}>
            {results.map(group => (
              <View key={group.key} style={styles.resultRow}>
                <View style={styles.rowInfo}>
                  <Text numberOfLines={2} style={styles.doneName}>{group.name}</Text>
                  <Text style={styles.meta}>
                    {[group.variations?.map(v => v.value).join(' · '), `${pt('sku')} ${group.sku || '—'}`].filter(Boolean).join(' · ')}
                  </Text>
                </View>
                <Pressable accessibilityRole="button" onPress={() => picking.linkAndOpen(group)} style={styles.secondaryButton}>
                  <Text style={styles.secondaryButtonText}>{code ? pt('linkCode') : pt('open')}</Text>
                </Pressable>
              </View>
            ))}
            {query.trim() && !results.length ? <Text style={styles.meta}>{pt('searchEmpty')}</Text> : null}
          </ScrollView>
          <Pressable accessibilityRole="button" onPress={picking.closeSearch} style={[styles.secondaryButton, { alignSelf: 'flex-end' }]}>
            <Text style={styles.secondaryButtonText}>{pt('back')}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  )
}

export default SearchModal
