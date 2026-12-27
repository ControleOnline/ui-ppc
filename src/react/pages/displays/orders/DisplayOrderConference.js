import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useNavigation, useRoute } from '@react-navigation/native'
import { useStore } from '@store'
import { api } from '@controleonline/ui-common/src/api'
import OrderHeader from '@controleonline/ui-orders/src/react/components/OrderHeader'
import OrderProducts from '@controleonline/ui-orders/src/react/components/OrderProducts'
import { useDisplayTheme } from '@controleonline/ui-ppc/src/react/theme/displayTheme'
import {
  normalizeQueueIdentificationMode,
  normalizeStatusIndicatorMode,
} from '@controleonline/ui-ppc/src/react/utils/displayPresentation'

import createStyles from './DisplayOrderConference.styles'
import {
  applyConferenceScan,
  buildConferencePresentationCards,
  buildConferenceTargets,
  getHydraItems,
  getOrderProductStatusColor,
  initializeConferenceState,
  normalizeConferenceOrderProducts,
  normalizeScanCode,
  parseConferenceEntityId,
  resolveConferenceProgress,
  resolveConferencePresentationProgress,
  resolveConferencePresentationTargets,
} from './orderConference'
import useKeyboardScanner from './useKeyboardScanner'
import CameraScanButton from '../../../components/scanner/CameraScanButton'
import EmbeddedCameraScanner from '../../../components/scanner/EmbeddedCameraScanner'
import { cameraFacingForDeviceConfig } from '../../../components/scanner/embeddedCameraScan'
import DisplayProductAssistant from '../../../components/assistant/DisplayProductAssistant'
import { productAssistantCode } from '../../../components/assistant/assistantRules'

const getFirstResponseMember = response => {
  const items = getHydraItems(response)
  if (items.length) return items[0]
  return response && typeof response === 'object' ? response : null
}

const formatApiError = error =>
  error?.message ||
  error?.description ||
  error?.errmsg ||
  global.t?.t('orders', 'message', 'unableCompleteOperation') ||
  'Nao foi possivel concluir a operacao.'

const getOrderProductsFromOrder = order =>
  normalizeConferenceOrderProducts(order?.orderProducts || order?.order_products)

const DisplayOrderConference = () => {
  const route = useRoute()
  const navigation = useNavigation()
  const ordersStore = useStore('orders')
  const ordersActions = ordersStore.actions
  const { item: currentDeviceConfig } = useStore('device_config').getters
  const { ppcColors } = useDisplayTheme()
  const styles = useMemo(() => createStyles(ppcColors), [ppcColors])

  const orderId = parseConferenceEntityId(route.params?.orderId || route.params?.id)
  const queueIdentificationMode = normalizeQueueIdentificationMode(
    route.params?.queueIdentificationMode,
  )
  const statusIndicatorMode = normalizeStatusIndicatorMode(
    route.params?.statusIndicatorMode,
  )
  const showUnitQuantity = route.params?.showUnitQuantity === true
  const showGroupNames = route.params?.showGroupNames === true

  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [conferenceState, setConferenceState] = useState(() =>
    initializeConferenceState([]),
  )
  const [manualCode, setManualCode] = useState('')
  const [readyLoading, setReadyLoading] = useState(false)
  const [persistingIds, setPersistingIds] = useState({})
  // Product of the last matched scan, shown by the product assistant block (app-community#2141).
  const [assistantCode, setAssistantCode] = useState('')
  const isWide = useWindowDimensions().width >= 900

  const persistedCheckedIdsRef = useRef({})

  const orderProducts = useMemo(() => getOrderProductsFromOrder(order), [order])
  const targets = useMemo(
    () => buildConferenceTargets(orderProducts, order?.status?.color || ppcColors.textSecondary),
    [order?.status?.color, orderProducts],
  )
  const presentationCards = useMemo(
    () => buildConferencePresentationCards(orderProducts, order?.status?.color),
    [order?.status?.color, orderProducts],
  )
  const progress = useMemo(
    () => resolveConferenceProgress(targets, conferenceState),
    [conferenceState, targets],
  )

  const orderProductsStyles = useMemo(() => ({
    itemRow: styles.itemRow,
    itemMainRow: styles.itemMainRow,
    itemContent: styles.itemContent,
    text: styles.text,
    qtyText: styles.qtyText,
    statusMarker: styles.statusMarker,
    metaWrap: styles.metaWrap,
    subText: styles.subText,
    groupWrap: styles.groupWrap,
    groupTitlePill: styles.groupTitlePill,
    groupTitle: styles.groupTitle,
    groupItem: styles.groupItem,
    groupItemMainRow: styles.groupItemMainRow,
    groupItemContent: styles.groupItemContent,
    groupItemText: styles.groupItemText,
    groupItemMetaWrap: styles.groupItemMetaWrap,
    groupItemMetaText: styles.groupItemMetaText,
    itemActions: styles.itemActions,
    groupItemActions: styles.groupItemActions,
    queueBadge: styles.queueBadge,
    queueBadgeDot: styles.queueBadgeDotHidden,
    queueBadgeText: styles.queueBadgeText,
    rootFamilySeparator: styles.rootFamilySeparator,
  }), [styles])

  const reloadOrder = useCallback(async () => {
    if (!orderId) return null

    setLoading(true)
    try {
      const response = await api.fetch(`/orders/${orderId}/conference`)
      const loadedOrder = getFirstResponseMember(response)

      if (loadedOrder) {
        setOrder(loadedOrder)
        ordersActions.syncOrder?.(loadedOrder)
      }

      return loadedOrder
    } catch (error) {
      Alert.alert(
        global.t?.t('orders', 'title', 'error') || 'Erro',
        formatApiError(error),
      )
      return null
    } finally {
      setLoading(false)
    }
  }, [orderId, ordersActions])

  useLayoutEffect(() => {
    navigation.setOptions({
      title: global.t?.t('orders', 'title', 'conference') || 'Conferencia',
      headerBackVisible: true,
    })
  }, [navigation])

  useEffect(() => {
    if (orderId) {
      void reloadOrder()
    }
  }, [orderId, reloadOrder])

  useEffect(() => {
    setConferenceState(current => {
      const next = initializeConferenceState(targets)
      const countsByOrderProductId = { ...next.countsByOrderProductId }

      Object.entries(current.countsByOrderProductId || {}).forEach(([targetId, count]) => {
        countsByOrderProductId[targetId] = Math.max(
          Number(countsByOrderProductId[targetId] || 0),
          Number(count || 0),
        )
      })

      return {
        countsByOrderProductId,
        scannedQueueIds: current.scannedQueueIds,
      }
    })
  }, [targets])

  const markOrderProductChecked = useCallback(async target => {
    const targetId = target?.orderProductId
    if (!targetId || persistedCheckedIdsRef.current[targetId]) return

    persistedCheckedIdsRef.current[targetId] = true
    setPersistingIds(current => ({ ...current, [targetId]: true }))

    try {
      await api.fetch(`/order_products/${targetId}/check`, { method: 'POST' })
      await reloadOrder()
    } catch (error) {
      delete persistedCheckedIdsRef.current[targetId]
      Alert.alert(
        global.t?.t('orders', 'title', 'error') || 'Erro',
        formatApiError(error),
      )
    } finally {
      setPersistingIds(current => {
        const next = { ...current }
        delete next[targetId]
        return next
      })
    }
  }, [reloadOrder])

  const handleScan = useCallback(rawScanCode => {
    const scanCode = normalizeScanCode(rawScanCode)
    if (!scanCode || !targets.length) return

    setConferenceState(currentState => {
      const result = applyConferenceScan(targets, currentState, scanCode)

      if (!result.matched) {
        Alert.alert(
          global.t?.t('orders', 'title', 'notFound') || 'Nao encontrado',
          `Codigo ${scanCode} nao pertence a este pedido.`,
        )
        return currentState
      }

      if (result.completedNow) {
        void markOrderProductChecked(result.target)
      }
      setAssistantCode(productAssistantCode(result.target?.orderProduct || {}))

      return result.state
    })
  }, [markOrderProductChecked, targets])

  useKeyboardScanner(handleScan)

  const handleManualSubmit = useCallback(() => {
    const code = normalizeScanCode(manualCode)
    setManualCode('')
    handleScan(code)
  }, [handleScan, manualCode])

  const handleReady = useCallback(async () => {
    if (!orderId || !progress.complete || readyLoading) return

    setReadyLoading(true)
    try {
      await api.fetch(`/orders/${orderId}/ready`, { method: 'POST' })
      navigation.goBack()
    } catch (error) {
      Alert.alert(
        global.t?.t('orders', 'title', 'error') || 'Erro',
        formatApiError(error),
      )
    } finally {
      setReadyLoading(false)
    }
  }, [navigation, orderId, progress.complete, readyLoading])

  const renderConferenceAction = useCallback(({ card, entry, entryType }) => {
    const presentationTargets = resolveConferencePresentationTargets(
      { card, entry, entryType },
      targets,
    )
    if (!presentationTargets.length) return null

    const itemProgress = resolveConferencePresentationProgress(
      presentationTargets,
      conferenceState,
    )
    const persisting = presentationTargets.some(target =>
      Boolean(persistingIds[target.orderProductId]),
    )

    return (
      <View style={[styles.progressPill, itemProgress.complete && styles.progressPillComplete]}>
        {persisting ? (
          <ActivityIndicator size="small" color={itemProgress.complete ? ppcColors.success : ppcColors.accentInfo} />
        ) : (
          <Text
            style={[
              styles.progressPillText,
              itemProgress.complete && styles.progressPillTextComplete,
            ]}
          >
            {`${itemProgress.checked}/${itemProgress.total}`}
          </Text>
        )}
      </View>
    )
  }, [ppcColors.success, conferenceState, persistingIds, ppcColors.accentInfo, styles, targets])

  if (loading && !order) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={ppcColors.accentInfo} />
          <Text style={styles.loadingText}>Carregando pedido...</Text>
        </View>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
      <EmbeddedCameraScanner deviceConfig={currentDeviceConfig} onScan={handleScan} />
      <View style={[styles.body, isWide && styles.bodyWide]}>
        <ScrollView style={styles.body} contentContainerStyle={styles.content}>
          <View style={styles.headerCard}>
            <OrderHeader
              order={order}
              isKds
              showPricing={false}
              showWaitingTime={false}
              metaText={order?.client?.name || ''}
            />
          </View>

          <View style={styles.productsCard}>
            {targets.length ? (
              <OrderProducts
                order={order}
                orderProducts={orderProducts}
                productCards={presentationCards}
                styles={orderProductsStyles}
                showDetails
                showDescriptions={false}
                showPricing={false}
                showImages
                showHierarchyGuides
                showRootStatusMarker={false}
                showGroupStatusMarker={false}
                hierarchyGuideColor={ppcColors.border}
                queueIdentificationMode={queueIdentificationMode}
                statusIndicatorMode={statusIndicatorMode}
                showUnitQuantity={showUnitQuantity}
                showGroupNames={showGroupNames}
                compact
                renderActions={renderConferenceAction}
                resolveItemColor={getOrderProductStatusColor}
              />
            ) : (
              <Text style={styles.emptyText}>Nenhum item conferivel neste pedido.</Text>
            )}
          </View>
        </ScrollView>
        <DisplayProductAssistant code={assistantCode} />
      </View>

      <View style={styles.footer}>
        <View style={styles.footerTop}>
          <View>
            <Text style={styles.footerLabel}>Conferencia</Text>
            <Text style={styles.footerCounter}>{`${progress.checked}/${progress.total}`}</Text>
          </View>
          {loading ? <ActivityIndicator size="small" color={ppcColors.accentInfo} /> : null}
        </View>

        <View style={styles.scanRow}>
          <TextInput
            value={manualCode}
            onChangeText={setManualCode}
            onSubmitEditing={handleManualSubmit}
            placeholder="Bipe ou digite o codigo"
            placeholderTextColor={ppcColors.textSecondary}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="done"
            style={[styles.scanInput, styles.scanInputFlex]}
          />
          <CameraScanButton facing={cameraFacingForDeviceConfig(currentDeviceConfig)} onScan={handleScan} />
        </View>

        <TouchableOpacity
          activeOpacity={0.88}
          disabled={!progress.complete || readyLoading}
          onPress={handleReady}
          style={[
            styles.readyButton,
            (!progress.complete || readyLoading) && styles.readyButtonDisabled,
          ]}
        >
          {readyLoading ? (
            <ActivityIndicator size="small" color={ppcColors.onAccent} />
          ) : (
            <Text style={styles.readyButtonText}>
              {global.t?.t('orders', 'button', 'orderReady') || 'Pedido pronto'}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  )
}

export default DisplayOrderConference
// TODO(store-first): quando este arquivo for mexido, mover a leitura para stores, remover api.fetch e evitar repassar dados em objetos quando o store ja resolver isso.
