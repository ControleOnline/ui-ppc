import React from 'react'
import { Image, Pressable, Text, View } from 'react-native'

import useProductCoverUrls, { normalizeProductId } from './useProductCoverUrls'
import { describeScanAlert, formatOrderIds, formatPackedAt, isBlockingScanAlert } from './scanAlert'

const t = (type, key) => global.t?.t('display', type, key)

const formatQuantity = value => {
  const quantity = Number(value || 0)
  return Number.isInteger(quantity) ? String(quantity) : quantity.toLocaleString('pt-BR')
}

const PackProduct = ({ product, coverUrl, styles }) => (
  <View style={styles.packProduct}>
    <View style={styles.packPhoto}>
      {coverUrl ? (
        <Image
          accessibilityLabel={product.name}
          source={{ uri: coverUrl }}
          style={styles.packPhotoImage}
          resizeMode="cover"
        />
      ) : null}
    </View>
    <View style={styles.packInfo}>
      <Text style={styles.packQuantity}>{`${formatQuantity(product.quantity)}×`}</Text>
      <Text style={styles.packName}>{product.name}</Text>
      {product.variation ? <Text style={styles.packVariation}>{product.variation}</Text> : null}
      {product.sku ? <Text style={styles.caption}>{`${t('label', 'sku')} ${product.sku}`}</Text> : null}
    </View>
  </View>
)

export const MarketplaceScanAlert = ({ shipments, styles }) => {
  const alert = shipments.scanAlert
  if (!alert) return null

  const blocking = isBlockingScanAlert(alert)

  return (
    <View style={styles.panelWrap}>
      <View accessibilityRole="alert" style={[styles.alertBox, blocking && styles.alertBoxDanger]}>
        <Text style={[styles.alertText, blocking && styles.alertTextDanger]}>{describeScanAlert(alert)}</Text>
        <Pressable accessibilityRole="button" onPress={shipments.dismissScanAlert} style={styles.secondaryButton}>
          <Text style={styles.secondaryButtonText}>{t('button', 'close')}</Text>
        </Pressable>
      </View>
    </View>
  )
}

const MarketplacePackPanel = ({ shipments, styles }) => {
  const { packing, summary, packedCount } = shipments
  const products = Array.isArray(packing?.products) ? packing.products : []
  const coverUrls = useProductCoverUrls(products.map(product => product?.product_id))

  if (!packing) return null

  const shipmentMode = packing.mode ? ` · ${packing.mode}` : ''
  const orderIds = Array.isArray(packing.order_ids) && packing.order_ids.length ? packing.order_ids : [packing.order_id]
  const packedAt = packing.packed ? formatPackedAt(packing.packed_at) : ''

  return (
    <View style={styles.panelWrap}>
      <View style={styles.packPanel}>
        <View style={styles.packHeader}>
          <Text style={styles.packHeaderTitle}>
            {`${t('label', 'scannedLabel')}${shipmentMode} · ${t('label', 'order')} ${formatOrderIds(orderIds)}`}
          </Text>
          <Text style={styles.packHeaderProgress}>
            {`${packedCount} ${t('label', 'packedOf')} ${summary.total} ${t('label', 'packedShipments')}`}
          </Text>
        </View>

        {packing.packed ? (
          <View accessibilityRole="alert" style={styles.alertBox}>
            <Text style={styles.alertText}>
              {`${t('message', 'alreadyPacked')}${packedAt ? ` (${packedAt})` : ''}`}
            </Text>
          </View>
        ) : null}

        {products.map((product, index) => (
          <PackProduct
            key={product.order_product_id || `${product.product_id}-${index}`}
            product={product}
            coverUrl={coverUrls[normalizeProductId(product.product_id)]}
            styles={styles}
          />
        ))}

        <View style={styles.packInstruction}>
          <Text style={styles.packInstructionText}>{t('message', 'packAndScanNext')}</Text>
          <Pressable accessibilityRole="button" onPress={shipments.closePacking} style={styles.secondaryButton}>
            <Text style={styles.secondaryButtonText}>{t('button', 'markPacked')}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  )
}

export default MarketplacePackPanel
