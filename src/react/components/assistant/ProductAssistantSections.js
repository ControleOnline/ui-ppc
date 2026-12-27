import React, { useState } from 'react'
import { Image, Pressable, Text, View } from 'react-native'

import { assistantText as at } from './assistantTexts'
import { formatQuantity, purchaseStatusTone, suggestionExplanation } from './assistantRules'

const money = value => {
  const amount = Number(value)
  return Number.isFinite(amount) && amount > 0 ? amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : '—'
}

const shortDate = value => {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString('pt-BR')
}

/** Photo, name, codes and where the code came from (product or label). */
export const ProductHeader = ({ data, coverUrl, styles }) => {
  const product = data.product || {}
  const isLabel = data.source === 'label'
  const ean = Array.isArray(product.barcodes) && product.barcodes.length ? product.barcodes[0] : ''
  return (
    <View style={styles.productRow}>
      {coverUrl ? (
        <Image accessibilityIgnoresInvertColors source={{ uri: coverUrl }} style={styles.photo} />
      ) : (
        <View style={styles.photoInitial}>
          <Text style={styles.photoInitialText}>{String(product.name || '?').charAt(0).toUpperCase()}</Text>
        </View>
      )}
      <View style={styles.productInfo}>
        <Text style={styles.productName} numberOfLines={2}>{product.name}</Text>
        <Text style={styles.productCode}>
          {[product.sku ? `${at('label', 'sku')} ${product.sku}` : '', ean ? `${at('label', 'ean')} ${ean}` : ''].filter(Boolean).join(' · ')}
        </Text>
        <View style={styles.sourceBadge}>
          <Text style={styles.sourceBadgeText}>{at('label', isLabel ? 'label' : 'product')}</Text>
        </View>
        {isLabel && data.label ? (
          <Text style={styles.productCode}>
            {[data.label.code, data.label.order_id ? `${at('label', 'order')} ${data.label.order_id}` : '', data.label.quantity ? `${at('label', 'labelQuantity')} ${formatQuantity(data.label.quantity)}` : ''].filter(Boolean).join(' · ')}
          </Text>
        ) : null}
      </View>
    </View>
  )
}

const Metric = ({ label, value, highlight, onHelp, styles }) => (
  <View style={[styles.metric, highlight && styles.metricHighlight]}>
    <View style={styles.metricLabelRow}>
      <Text style={styles.metricLabel}>{label}</Text>
      {onHelp ? (
        <Pressable accessibilityRole="button" accessibilityLabel={at('button', 'explain')} hitSlop={8} onPress={onHelp} style={styles.help}>
          <Text style={styles.helpText}>?</Text>
        </Pressable>
      ) : null}
    </View>
    <Text style={[styles.metricValue, highlight && styles.metricValueHighlight]}>{value}</Text>
  </View>
)

const REASON_TEXT = { below_minimum: 'belowMinimum', enough: 'enough', no_minimum: 'noMinimum' }

/** Em estoque / Já comprado / Comprar (highlighted, "?" explains the maths). */
export const StockMetrics = ({ data, items, styles }) => {
  const [explain, setExplain] = useState(false)
  const numbers = suggestionExplanation(data)
  const metrics = []
  if (items.includes('stock')) metrics.push(<Metric key="stock" label={at('label', 'stock')} value={formatQuantity(numbers.available)} styles={styles} />)
  if (items.includes('purchased')) metrics.push(<Metric key="purchased" label={at('label', 'purchased')} value={formatQuantity(numbers.purchased)} styles={styles} />)
  if (items.includes('suggestion')) {
    metrics.push(<Metric key="suggestion" highlight label={at('label', 'suggestion')} value={formatQuantity(numbers.quantity)} onHelp={() => setExplain(v => !v)} styles={styles} />)
  }
  if (!metrics.length) return null
  return (
    <View style={styles.section}>
      <View style={styles.metrics}>{metrics}</View>
      {explain && items.includes('suggestion') ? (
        <View style={styles.explain}>
          <Text style={styles.explainTitle}>{at('title', 'howSuggestion')}</Text>
          <Text style={styles.explainText}>{at('message', 'position')}</Text>
          <Text style={styles.explainText}>
            {`${formatQuantity(numbers.available)} + ${formatQuantity(numbers.transit)} − ${formatQuantity(numbers.reserved)} + ${formatQuantity(numbers.purchased)} = ${formatQuantity(numbers.position)} · ${at('label', 'minimumShort')} ${formatQuantity(numbers.minimum)} · ${at('label', 'maximumShort')} ${formatQuantity(numbers.maximum)}`}
          </Text>
          <Text style={styles.explainText}>{at('message', REASON_TEXT[numbers.reason] || 'enough')}</Text>
        </View>
      ) : null}
    </View>
  )
}

/** "Onde está": only when the API sends addresses (the addressing does not exist yet). */
export const Addresses = ({ addresses, styles }) => {
  if (!Array.isArray(addresses) || !addresses.length) return null
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{at('title', 'whereIs')}</Text>
      {addresses.map((address, index) => (
        <View key={`${address.label}-${index}`} style={styles.line}>
          <Text style={styles.lineMain}>{address.label}</Text>
          <Text style={styles.lineSide}>{`${formatQuantity(address.quantity)} ${at('label', 'units')}`}</Text>
        </View>
      ))}
    </View>
  )
}

export const Suppliers = ({ suppliers, styles }) => (
  <View style={styles.section}>
    <Text style={styles.sectionTitle}>{at('title', 'suppliers')}</Text>
    {!suppliers.length ? <Text style={styles.empty}>{at('label', 'noSuppliers')}</Text> : null}
    {suppliers.map(supplier => (
      <View key={supplier.id} style={styles.line}>
        <Text style={styles.lineMain}>{supplier.name}</Text>
        <Text style={styles.lineSide}>
          {[
            supplier.last_price || supplier.cost_price ? `${at('label', 'lastPrice')} ${money(supplier.last_price || supplier.cost_price)}` : '',
            shortDate(supplier.last_date),
            supplier.lead_time_days ? `${at('label', 'leadTime')} ${supplier.lead_time_days} ${at('label', 'days')}` : '',
          ].filter(Boolean).join(' · ')}
        </Text>
      </View>
    ))}
  </View>
)

const DOT = { success: 'dotSuccess', warning: 'dotWarning', danger: 'dotDanger' }

export const LastPurchases = ({ purchases, styles }) => (
  <View style={styles.section}>
    <Text style={styles.sectionTitle}>{at('title', 'lastPurchases')}</Text>
    {!purchases.length ? <Text style={styles.empty}>{at('label', 'noPurchases')}</Text> : null}
    {purchases.map(purchase => (
      <View key={purchase.order_id} style={styles.line}>
        <View style={{ flex: 1 }}>
          <Text style={styles.lineMain}>{`#${purchase.order_id} · ${purchase.supplier || '—'}`}</Text>
          <View style={styles.statusRow}>
            <View style={[styles.dot, styles[DOT[purchaseStatusTone(purchase.real_status)]]]} />
            <Text style={styles.lineSide}>{purchase.status || purchase.real_status || ''}</Text>
          </View>
        </View>
        <Text style={styles.lineSide}>
          {`${formatQuantity(purchase.quantity)} ${at('label', 'units')} · ${money(purchase.price)} · ${shortDate(purchase.date)}`}
        </Text>
      </View>
    ))}
  </View>
)
