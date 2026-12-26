import React from 'react'
import { Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native'

import { normalizeProductId } from '../../orders/marketplace/useProductCoverUrls'
import { formatQuantity } from '../pickingRules'
import { pt } from '../pickingTexts'
import { Thumb } from './PickingParts'

// Phone width: the photo is capped (Design/UX, ui-ppc#116) so price, stock and "Voltar" show without scrolling.
const COMPACT_WIDTH = 600

const formatMoney = value => {
  const amount = Number(value)
  return Number.isFinite(amount) && amount > 0
    ? amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
    : '—'
}

/**
 * Product lookup (ui-ppc#115): a product scanned with nothing to pick. Shows photo, price, stock per
 * warehouse and Full; nothing is recorded. Closes by itself or on the next scan.
 */
const ConsultScreen = ({ picking, coverUrls, styles }) => {
  const { width } = useWindowDimensions()
  const info = picking.notFound
  const product = info?.product
  if (!product) return null
  const stock = product.stock || { warehouses: [], own: 0, full: null }
  const barcodes = Array.isArray(product.barcodes) && product.barcodes.length ? product.barcodes.join(', ') : info.code
  const compact = width < COMPACT_WIDTH

  return (
    <ScrollView contentContainerStyle={[styles.productWrap, compact && styles.productWrapCompact]}>
      <Thumb
        group={product}
        coverUrl={coverUrls[normalizeProductId(product.product_id)]}
        styles={styles}
        big
        photoStyle={compact ? styles.consultPhotoCompact : null}
        initialStyle={compact ? styles.consultInitialCompact : null}
      />
      <View style={styles.productInfo}>
        <View accessibilityRole="alert" style={styles.consultBanner}>
          <Text style={styles.consultBannerText}>{`${pt('consultTitle')} · ${pt('consultHint')}`}</Text>
        </View>
        <Text style={styles.productName}>{product.name}</Text>
        <Text style={styles.meta}>{`${pt('sku')} ${product.sku || '—'} · ${pt('ean')} ${barcodes}`}</Text>
        <View style={styles.statGrid}>
          <View style={styles.stat}>
            <Text style={styles.statLabel}>{pt('price')}</Text>
            <Text style={styles.statValue}>{formatMoney(product.price)}</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statLabel}>{pt('stockOwn')}</Text>
            <Text style={styles.statValue}>{formatQuantity(stock.own)}</Text>
          </View>
          <View style={[styles.stat, styles.statLeft]}>
            <Text style={styles.statLabel}>{pt('stockFull')}</Text>
            <Text style={[styles.statValue, styles.statValueAccent]}>{stock.full === null || stock.full === undefined ? '—' : formatQuantity(stock.full)}</Text>
          </View>
        </View>
        <Text style={styles.fieldLabel}>{pt('stockByWarehouse')}</Text>
        {stock.warehouses?.length ? stock.warehouses.map(warehouse => (
          <View key={warehouse.id || warehouse.name} style={styles.resultRow}>
            <Text style={[styles.doneName, { flex: 1 }]}>{warehouse.name || '—'}</Text>
            <Text style={styles.rowCountNumberSmall}>{formatQuantity(warehouse.available)}</Text>
          </View>
        )) : <Text style={styles.meta}>{pt('noStock')}</Text>}
        <Text style={styles.alertHint}>{pt('autoClose')}</Text>
        <Pressable accessibilityRole="button" onPress={picking.backToList} style={[styles.secondaryButton, { alignSelf: 'flex-start' }]}>
          <Text style={styles.secondaryButtonText}>{pt('back')}</Text>
        </Pressable>
      </View>
    </ScrollView>
  )
}

// Neither a product nor a label (ui-ppc#115). No search here (ui-ppc#71): the magnifier in the header
// opens it (the prototype never puts a search button inside a result), and right after this screen the product chosen there learns the code.
const NotFoundScreen = ({ picking, styles }) => {
  const info = picking.notFound
  if (!info) return null

  return (
    <ScrollView contentContainerStyle={styles.centerWrap}>
      <View accessibilityRole="alert" style={styles.alertCard}>
        <Text style={styles.alertTitle}>{pt('unknownCode')}</Text>
        <Text style={styles.alertText}>{info.code}</Text>
        <Text style={styles.alertHint}>{pt('unknownCodeHint')}</Text>
        <Text style={styles.alertHint}>{pt('autoClose')}</Text>
        <View style={styles.footerActions}>
          <Pressable accessibilityRole="button" onPress={picking.backToList} style={styles.secondaryButton}>
            <Text style={styles.secondaryButtonText}>{pt('back')}</Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  )
}

export { NotFoundScreen }
export default ConsultScreen
