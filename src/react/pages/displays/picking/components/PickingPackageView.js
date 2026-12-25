import React from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'

import { normalizeProductId } from '../../orders/marketplace/useProductCoverUrls'
import { formatQuantity as formatItemQuantity, summarizePackage } from '../../orders/marketplace/productConference'
import { formatShipmentDetails } from '../../orders/marketplace/ProductConferenceStage'
import { packageRows } from '../pickingRules'
import { pt } from '../pickingTexts'
import { Thumb, Variations } from './PickingParts'

// Label scanned: everything inside the package and one big button to close it (ui-ppc#85).
// Read-only twin of PendingRow: same photo/name/variation layout, quantity shown big as text.
const PackageRow = ({ row, coverUrl, styles }) => (
  <View style={styles.row}>
    <Thumb group={row} coverUrl={coverUrl} styles={styles} />
    <View style={styles.rowInfo}>
      <Text style={styles.rowName}>{row.name}</Text>
      <View style={styles.chips}><Variations group={row} styles={styles} /></View>
    </View>
    <Text accessibilityLabel={`${formatItemQuantity(row.quantity)} ${pt('units')}`} style={styles.rowCountNumber}>
      {`${formatItemQuantity(row.quantity)}×`}
    </Text>
  </View>
)

const PackageView = ({ shipments, styles, onUndo, coverUrls }) => {
  const summary = summarizePackage(shipments.packing)
  return (
    <ScrollView contentContainerStyle={styles.body}>
      <View style={styles.pendingColumn}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            {`${summary.packed ? pt('packageTitle') : pt('packedTitle')} · ${summary.itemCount} ${pt('items')} · ${formatItemQuantity(summary.totalUnits)} ${pt('units')}`}
          </Text>
          {formatShipmentDetails(shipments.packing) ? (
            <Text style={styles.packageDetails}>{formatShipmentDetails(shipments.packing)}</Text>
          ) : null}
          <Text style={styles.sectionHint}>{pt('packageHint')}</Text>
        </View>
        {summary.packed ? (
          <View accessibilityRole="alert" style={[styles.banner, styles.bannerNeutral]}>
            <Text style={styles.bannerTitleNeutral}>{pt('packageAlreadyClosed')}</Text>
          </View>
        ) : null}
        {packageRows(summary.items).map(row => (
          <PackageRow key={row.key} row={row} coverUrl={coverUrls[normalizeProductId(row.product_id)]} styles={styles} />
        ))}
        <Pressable accessibilityRole="button" onPress={shipments.closePacking} style={[styles.primaryButton, { minHeight: 72 }]}>
          <Text style={styles.primaryButtonText}>{summary.packed ? pt('back') : pt('closePackage')}</Text>
        </Pressable>
        {!summary.packed ? (
          <Pressable accessibilityRole="button" onPress={onUndo} style={[styles.secondaryButton, { alignSelf: 'flex-start' }]}>
            <Text style={styles.secondaryButtonText}>{pt('undoPacking')}</Text>
          </Pressable>
        ) : null}
      </View>
    </ScrollView>
  )
}

export default PackageView
