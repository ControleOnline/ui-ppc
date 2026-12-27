import React, { useEffect, useMemo, useState } from 'react'
import { Pressable, Text, TextInput, View } from 'react-native'

import useProductCoverUrls, { normalizeProductId } from '../../pages/displays/orders/marketplace/useProductCoverUrls'
import useAssistantTheme from './useAssistantTheme'
import createStyles from './ProductAssistantResult.styles'
import { assistantText as at } from './assistantTexts'
import { splitItems } from './assistantRules'
import { Addresses, LastPurchases, ProductHeader, StockMetrics, Suppliers } from './ProductAssistantSections'

const renderItems = (keys, data, styles) => {
  const blocks = []
  const metrics = keys.filter(key => ['stock', 'purchased', 'suggestion'].includes(key))
  if (metrics.length) blocks.push(<StockMetrics key="metrics" data={data} items={metrics} styles={styles} />)
  if (keys.includes('addresses')) blocks.push(<Addresses key="addresses" addresses={data.addresses} styles={styles} />)
  if (keys.includes('suppliers')) blocks.push(<Suppliers key="suppliers" suppliers={data.suppliers} styles={styles} />)
  if (keys.includes('last_purchases')) blocks.push(<LastPurchases key="last" purchases={data.last_purchases} styles={styles} />)
  return blocks
}

const CodeField = ({ initial = '', onSubmit, styles, theme }) => {
  const [code, setCode] = useState(initial)
  useEffect(() => setCode(initial), [initial])
  return (
    <>
      <TextInput
        accessibilityLabel={at('message', 'typeCode')}
        autoCapitalize="none"
        onChangeText={setCode}
        onSubmitEditing={() => onSubmit?.(code)}
        placeholder={at('message', 'typeCode')}
        placeholderTextColor={theme.textSecondary}
        returnKeyType="search"
        style={styles.input}
        value={code}
      />
      <Pressable accessibilityRole="button" onPress={() => onSubmit?.(code)} style={styles.secondaryButton}>
        <Text style={styles.secondaryButtonText}>{at('button', 'search')}</Text>
      </Pressable>
    </>
  )
}

/**
 * Result of the product assistant (app-community#2141), the same block in the floating assistant and on
 * the PCP displays. `result` = useProductAssistant().result. Resumo/Detalhes follow the company settings;
 * with nothing in Detalhes there are no tabs. `onScanAnother` absent = no main action (display use).
 */
const ProductAssistantResult = ({ result, settings, onScanAnother, onRetry, onSubmitCode }) => {
  const { theme } = useAssistantTheme()
  const styles = useMemo(() => createStyles(theme), [theme])
  const [tab, setTab] = useState('summary')
  const data = result?.data
  const productId = normalizeProductId(data?.product?.id)
  const coverUrls = useProductCoverUrls(productId ? [productId] : [])
  const split = useMemo(() => splitItems(settings, data?.source), [data?.source, settings])

  useEffect(() => setTab('summary'), [result?.code])

  const mainAction = onScanAnother ? (
    <Pressable accessibilityRole="button" onPress={onScanAnother} style={styles.primaryButton}>
      <Text style={styles.primaryButtonText}>{at('button', 'scanAnother')}</Text>
    </Pressable>
  ) : null

  if (!result || result.state === 'idle') return null

  if (result.state === 'loading') {
    return (
      <View accessibilityState={{ busy: true }} style={styles.wrap}>
        <View style={styles.productRow}>
          <View style={styles.photo} />
          <View style={styles.productInfo}>
            <View style={[styles.skeleton, { width: '70%' }]} />
            <View style={[styles.skeleton, { width: '40%' }]} />
          </View>
        </View>
        <View style={styles.metrics}>
          {[0, 1, 2].map(key => <View key={key} style={[styles.metric, { height: 72 }]} />)}
        </View>
      </View>
    )
  }

  if (result.state !== 'found') {
    const offline = result.state === 'offline' || result.state === 'error'
    return (
      <View style={styles.wrap}>
        <View accessibilityRole="alert" style={styles.stateBox}>
          <Text style={styles.stateTitle}>{offline ? at('message', result.state === 'offline' ? 'offline' : 'loadError') : at('message', 'notFound')}</Text>
          <Text style={styles.stateText}>{offline ? at('message', 'offlineHint') : `${result.code} · ${at('message', 'notFoundHint')}`}</Text>
          {offline && onRetry ? (
            <Pressable accessibilityRole="button" onPress={onRetry} style={styles.secondaryButton}>
              <Text style={styles.secondaryButtonText}>{at('button', 'tryAgain')}</Text>
            </Pressable>
          ) : null}
          {onSubmitCode ? <CodeField initial={offline ? result.code : ''} onSubmit={onSubmitCode} styles={styles} theme={theme} /> : null}
        </View>
        {mainAction}
      </View>
    )
  }

  const visible = tab === 'details' && split.showTabs ? split.details : split.summary
  return (
    <View style={styles.wrap}>
      {split.showTabs ? (
        <View accessibilityRole="tablist" style={styles.tabs}>
          {['summary', 'details'].map(key => (
            <Pressable
              key={key}
              accessibilityRole="tab"
              accessibilityState={{ selected: tab === key }}
              onPress={() => setTab(key)}
              style={[styles.tab, tab === key && styles.tabActive]}
            >
              <Text style={[styles.tabText, tab === key && styles.tabTextActive]}>{at('title', key)}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      {tab === 'summary' || !split.showTabs ? <ProductHeader data={data} coverUrl={coverUrls[productId]} styles={styles} /> : null}
      {renderItems(visible, data, styles)}
      {mainAction}
    </View>
  )
}

export default ProductAssistantResult
