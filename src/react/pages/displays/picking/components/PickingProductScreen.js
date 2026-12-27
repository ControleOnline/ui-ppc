import React, { useEffect, useRef } from 'react'
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native'

import { normalizeProductId } from '../../orders/marketplace/useProductCoverUrls'
import { formatQuantity, swatchOf } from '../pickingRules'
import { pt } from '../pickingTexts'
import { ScreenBar, Thumb, Variations } from './PickingParts'
import usePickingStock from '../usePickingStock'

// Stock of the product (ui-ppc#147): own warehouses and Full, read from the product assistant scan.
const StockCard = ({ stock, styles }) => {
  const value = stock.state === 'ready' ? stock.stock : null
  const placeholder = stock.state === 'loading' ? '…' : '—'
  return (
    <View style={styles.stockCard}>
      <View style={styles.statGrid}>
        <View style={styles.stat}>
          <Text style={styles.statLabel}>{pt('stockOwn')}</Text>
          <Text style={styles.statValueSmall}>{value ? formatQuantity(value.own) : placeholder}</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statLabel}>{pt('stockFull')}</Text>
          <Text style={styles.statValueSmall}>{value && value.full !== null ? formatQuantity(value.full) : (value ? '—' : placeholder)}</Text>
        </View>
      </View>
      {value && value.warehouses.length > 1 ? value.warehouses.map(warehouse => (
        <View key={warehouse.id || warehouse.name} style={styles.resultRow}>
          <Text style={[styles.doneName, { flex: 1 }]}>{warehouse.name || '—'}</Text>
          <Text style={styles.rowCountNumberSmall}>{formatQuantity(warehouse.available)}</Text>
        </View>
      )) : null}
      {stock.state === 'error' ? <Text style={styles.meta}>{pt('stockUnavailable')}</Text> : null}
    </View>
  )
}

/**
 * Product screen of the picking (ui-ppc#147): top bar with "✕ Fechar" (back to the list at once), small
 * photo, what to pick (to pick / picked / left), the quantity box and the stock. The configurable
 * information of the display is the product assistant beside it (DisplayProductAssistant, PCP app).
 */
const ProductScreen = ({ picking, coverUrls, styles, companyId }) => {
  const group = picking.current
  const inputRef = useRef(null)
  const stock = usePickingStock({ companyId, group })

  // The numeric keypad types straight into the field: keep the focus there while the product is open.
  useEffect(() => {
    if (group && !group.complete) {
      const timer = setTimeout(() => inputRef.current?.focus?.(), 50)
      return () => clearTimeout(timer)
    }
    return undefined
  }, [group])

  if (!group) return null
  const barcode = Array.isArray(group.barcodes) && group.barcodes.length ? group.barcodes.join(', ') : pt('noEan')
  const coverUrl = coverUrls[normalizeProductId(group.product_id)]

  return (
    <View style={styles.productScreen}>
      <ScreenBar
        title={group.name}
        subtitle={`${pt('sku')} ${group.sku || '—'} · ${pt('ean')} ${barcode} · ${group.orders} ${pt('orders')}`}
        onClose={picking.backToList}
        styles={styles}
        leading={<Thumb group={group} coverUrl={coverUrl} styles={styles} />}
      />
      <ScrollView contentContainerStyle={styles.productBody} keyboardShouldPersistTaps="handled">
        {group.complete ? (
          <View accessibilityRole="alert" style={styles.alreadyBanner}>
            <Text style={styles.alreadyText}>
              {`${pt('alreadyPicked')} — ${formatQuantity(group.total)} ${pt('of')} ${formatQuantity(group.total)}`}
            </Text>
          </View>
        ) : null}
        {Array.isArray(group.variations) && group.variations.length ? (
          <View style={styles.chips}><Variations group={group} styles={styles} big /></View>
        ) : null}
        <View style={styles.statGrid}>
          <View style={styles.stat}>
            <Text style={styles.statLabel}>{pt('toPickBox')}</Text>
            <Text style={styles.statValue}>{formatQuantity(group.total)}</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statLabel}>{pt('pickedBox')}</Text>
            <Text style={[styles.statValue, styles.statValueSuccess]}>{formatQuantity(group.picked)}</Text>
          </View>
          <View style={[styles.stat, styles.statLeft]}>
            <Text style={styles.statLabel}>{pt('leftBox')}</Text>
            <Text style={[styles.statValue, styles.statValueAccent]}>{formatQuantity(group.remaining)}</Text>
          </View>
        </View>

        {!group.complete ? (
          <View style={{ gap: 8 }}>
            <Text nativeID="picking-quantity-label" style={styles.fieldLabel}>{pt('howMany')}</Text>
            <View style={styles.quantityRow}>
              <TextInput
                ref={inputRef}
                accessibilityLabel={pt('howMany')}
                accessibilityLabelledBy="picking-quantity-label"
                autoFocus
                keyboardType="numeric"
                inputMode="numeric"
                placeholder={formatQuantity(group.remaining)}
                value={picking.quantity}
                onChangeText={picking.setQuantity}
                onSubmitEditing={event => picking.submitQuantity(event?.nativeEvent?.text ?? picking.quantity)}
                blurOnSubmit={false}
                editable={!picking.saving}
                style={styles.quantityInput}
              />
              <Pressable
                accessibilityRole="button"
                disabled={picking.saving}
                onPress={() => picking.submitQuantity()}
                style={[styles.primaryButton, picking.saving && styles.disabled]}
              >
                <Text style={styles.primaryButtonText}>{pt('confirm')}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={picking.saving}
                onPress={picking.pickAll}
                style={[styles.secondaryButton, { minHeight: 64 }, picking.saving && styles.disabled]}
              >
                <Text style={styles.secondaryButtonText}>{`${pt('pickAll')} (${formatQuantity(group.remaining)})`}</Text>
              </Pressable>
            </View>
            <Text style={styles.meta}>{pt('quantityHint')}</Text>
          </View>
        ) : null}

        <Text style={styles.fieldLabel}>{pt('stockTitle')}</Text>
        <StockCard stock={stock} styles={styles} />

        <View style={styles.footerActions}>
          <Pressable accessibilityRole="button" onPress={picking.backToList} style={styles.secondaryButton}>
            <Text style={styles.secondaryButtonText}>{pt('back')}</Text>
          </Pressable>
          {Number(group.picked) > 0 ? (
            <Pressable accessibilityRole="button" disabled={picking.saving} onPress={picking.undoOne} style={styles.linkButton}>
              <Text style={styles.linkButtonText}>{pt('undoOne')}</Text>
            </Pressable>
          ) : null}
        </View>
      </ScrollView>
    </View>
  )
}

const ChooseScreen = ({ picking, styles }) => (
  <View style={styles.productScreen}>
  <ScreenBar title={pt('chooseTitle')} onClose={picking.backToList} styles={styles} />
  <ScrollView contentContainerStyle={styles.chooseWrap}>
    <Text style={styles.sectionHint}>{pt('chooseHint')}</Text>
    <View style={styles.chooseGrid}>
      {picking.choices.map(group => {
        const swatch = swatchOf(group.variations?.[0])
        return (
          <Pressable key={group.key} accessibilityRole="button" onPress={() => picking.openGroup(group)} style={styles.chooseCard}>
            {swatch ? <View style={[styles.chooseSwatch, { backgroundColor: swatch }]} /> : null}
            <Text style={styles.chooseValue}>{group.variations?.map(v => v.value).join(' · ') || group.name}</Text>
            <Text style={styles.meta}>{group.name}</Text>
            <Text style={styles.meta}>
              {group.complete ? pt('alreadyPicked') : `${pt('left')} ${formatQuantity(group.remaining)}`}
            </Text>
          </Pressable>
        )
      })}
    </View>
    <Pressable accessibilityRole="button" onPress={picking.backToList} style={[styles.secondaryButton, { alignSelf: 'flex-start' }]}>
      <Text style={styles.secondaryButtonText}>{pt('back')}</Text>
    </Pressable>
  </ScrollView>
  </View>
)

export { ChooseScreen }
export default ProductScreen
