/*
 * Regra do display `orders`
 * - Este fluxo precisa reagir a novos pedidos em tempo real, sem refresh manual.
 * - O runtime compartilhado e o store de pedidos sao a fonte de verdade.
 * - O aviso sonoro operacional vem do contrato central do websocket.
 */

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  Dimensions,
  FlatList,
  Pressable,
  Text,
  View,
  useWindowDimensions,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useIsFocused, useNavigation, useRoute } from '@react-navigation/native'
import { useStore } from '@store'
import { api } from '@controleonline/ui-common/src/api'
import CompactFilterSelector from '@controleonline/ui-default/src/react/components/filters/CompactFilterSelector'
import DateShortcutFilter from '@controleonline/ui-default/src/react/components/filters/DateShortcutFilter'
import OrderHeader, {
  resolveDisplayedOrderStatus,
} from '@controleonline/ui-orders/src/react/components/OrderHeader'
import OrderProducts from '@controleonline/ui-orders/src/react/components/OrderProducts'
import OrderStackedTopBar from '@controleonline/ui-orders/src/react/pages/orders/sales/components/OrderStackedTopBar'
import { tint, useDisplayTheme } from '@controleonline/ui-ppc/src/react/theme/displayTheme'
import { normalizeEntityId } from '@controleonline/ui-common/src/react/utils/paymentDevices'
import {
  DEFAULT_DATE_FILTER_KEY,
  getDateRange,
} from '@controleonline/ui-common/src/react/utils/dateRangeFilter'
import {
  DISPLAY_TYPE_CONFERENCE,
  isConferenceDisplayType,
  isTrackingDisplayType,
  normalizeDisplayType,
} from '@controleonline/ui-ppc/src/react/utils/displayTypes'

import RealtimeDebugBar from '@controleonline/ui-ppc/src/react/components/RealtimeDebugBar'
import {
  DISPLAY_ORDERS_PAGE_SIZE,
  extractCollectionItems,
  extractCollectionTotalItems,
  flattenOrdersPages,
  getNextOrdersPageNumber,
  hasMoreOrdersPages,
  mergeOrdersPage,
} from './ordersPagination'
import {
  ORDERS_SAFETY_REFRESH_MS,
  shouldSyncOnRealtimeReconnect,
} from './ordersRealtimeRefresh'
import { resolveOrdersTopCounterValue } from './ordersTopCounter'
import createStyles from './index.styles'
import { resolveDisplayPresentation } from '@controleonline/ui-ppc/src/react/utils/displayPresentation'
import { orderMatchesRouting } from '../displayRouting'
import { fetchDisplayRouting } from '../displayRoutingApi'
import useBrowserVisibilityRefresh from '@controleonline/ui-ppc/src/react/utils/useBrowserVisibilityRefresh'
import DisplayDeliveryMap from './DisplayDeliveryMap'
import DisplayConferenceAutoPrintDispatcher from './DisplayConferenceAutoPrintDispatcher'
import TvAutoScrollView from './TvAutoScrollView'
import {
  buildDisplayOrdersQueueQuery,
  DEFAULT_DISPLAY_ORDER_STATUS_FILTER,
  resolveDisplayOrderStatusFilter,
} from './ordersFilters'
import {
  resolveResponsiveOrderColumns,
  resolveResponsiveOrderViewportWidth,
} from './responsiveColumns'
import {
  buildTvTicketGridSlots,
  resolveTvTicketGridColumns,
} from './tvTicketGrid'
import { resolveOrderItemsTotal } from './orderItemsTotal'
import {
  AUTO_PRINT_FILTER_NOT_FULL,
  appendPendingConferenceAutoPrintJob,
  buildConferenceAutoPrintMessageFingerprint,
  isConferenceOrderPrinted,
  isRelevantConferenceAutoPrintMessage,
  removePendingConferenceAutoPrintJob,
} from './conferenceAutoPrint'
import OperationalInsightsDock from './OperationalInsightsDock'
import useMarketplaceShipments from './marketplace/useMarketplaceShipments'
import { MarketplaceLabelPrintButton } from './marketplace/MarketplaceLabelPrintPanel'
import MarketplaceShipmentsPanels, { MarketplacePrintPanel } from './marketplace/MarketplaceShipmentsPanels'
import ProductConferenceStage from './marketplace/ProductConferenceStage'
import ShipmentHeaderCounter, { ShipmentCounterErrorNotice } from './marketplace/ShipmentHeaderCounter'
import useMercadoLivreConnected from './marketplace/useMercadoLivreConnected'
import CameraScanButton from '../../../components/scanner/CameraScanButton'
import EmbeddedCameraScanner from '../../../components/scanner/EmbeddedCameraScanner'
import { cameraFacingForDeviceConfig } from '../../../components/scanner/embeddedCameraScan'
import { isFulfillmentOrder } from './marketplace/fulfillment'
import { isDisplayLabelPrintEnabled } from './marketplace/labelPrintSetting'

const { isDisplayVisibleOrder } = require('./orderVisibility')

const formatDebugClock = value => {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '--'

  const pad = entry => String(entry).padStart(2, '0')
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

const MAX_PROCESSED_CONFERENCE_PRINT_EVENTS = 200

const parseEntityId = value => {
  if (!value) return null
  if (typeof value === 'number') return value
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (/^\d+$/.test(trimmed)) return Number(trimmed)
    const iriMatch = trimmed.match(/\/(\d+)(?:\/)?$/)
    if (iriMatch?.[1]) return Number(iriMatch[1])
    return null
  }
  if (typeof value?.id === 'number') return value.id
  if (typeof value?.id === 'string') return parseEntityId(value.id)
  if (value?.['@id']) return parseEntityId(String(value['@id']))
  return null
}

const isMessageForCompany = (message, companyId) => {
  if (!message) return false

  const expectedCompanyId = parseEntityId(companyId)
  const messageCompanyId = parseEntityId(message.company)

  if (!expectedCompanyId || !messageCompanyId) {
    return true
  }

  return expectedCompanyId === messageCompanyId
}

const removeConsumedMessages = (messages, companyId) =>
  (Array.isArray(messages) ? messages : []).filter(
    message => !isMessageForCompany(message, companyId),
  )

const getFirstResponseMember = response => {
  if (Array.isArray(response?.member)) return response.member[0] || null
  if (Array.isArray(response?.['hydra:member'])) return response['hydra:member'][0] || null
  return response && typeof response === 'object' ? response : null
}

const getStatusVisual = (order, ppcColors) => {
  const statusPresentation = resolveDisplayedOrderStatus(order, ppcColors.textSecondary)

  return {
    label: statusPresentation.labelUpper,
    textColor: statusPresentation.color,
    borderColor: tint(statusPresentation.color, 0.42),
    bgColor: tint(statusPresentation.color, 0.12),
  }
}

const translateRefreshDebugToken = value => {
  switch (String(value || '').trim()) {
    case 'boot':
      return global.t?.t('display', 'label', 'boot')
    case 'startup':
      return global.t?.t('display', 'label', 'startup')
    case 'manual':
      return global.t?.t('display', 'label', 'manual')
    case 'scroll':
      return global.t?.t('display', 'label', 'scroll')
    case 'load-more':
      return global.t?.t('display', 'label', 'loadMore')
    case 'socket':
      return global.t?.t('display', 'label', 'socket')
    case 'queues':
      return global.t?.t('display', 'label', 'queues')
    case 'orders':
      return global.t?.t('display', 'label', 'orders')
    case 'focus':
      return global.t?.t('display', 'label', 'focus')
    case 'screen-focus':
      return global.t?.t('display', 'label', 'screenFocus')
    case 'interval':
      return global.t?.t('display', 'label', 'interval')
    default:
      return value
  }
}

const formatRefreshDebugDetail = detail => {
  const normalizedDetail = String(detail || '').trim()
  if (!normalizedDetail) return ''

  const pageFailedMatch = normalizedDetail.match(/^page (\d+) failed$/)
  if (pageFailedMatch?.[1]) {
    return `${global.t?.t('display', 'label', 'page')} ${pageFailedMatch[1]} ${global.t?.t('display', 'label', 'failed')}`
  }

  const pageMatch = normalizedDetail.match(/^page (\d+)(?: \((.+)\))?$/)
  if (pageMatch?.[1]) {
    const nextDetail = pageMatch[2]
      ? ` (${translateRefreshDebugToken(pageMatch[2])})`
      : ''

    return `${global.t?.t('display', 'label', 'page')} ${pageMatch[1]}${nextDetail}`
  }

  if (normalizedDetail.includes('+')) {
    return normalizedDetail
      .split('+')
      .map(translateRefreshDebugToken)
      .join(' + ')
  }

  return translateRefreshDebugToken(normalizedDetail)
}

const createEmptyCustomDateRange = () => ({
  from: '',
  to: '',
})

const DISPLAY_ORDER_STATUS_OPTIONS = [
  { key: 'all', label: 'Todos' },
  { key: 'open', label: 'Aberto' },
  { key: 'pending', label: 'Pendente' },
  { key: 'closed', label: 'Fechado' },
  { key: 'canceled', label: 'Cancelado' },
]

const Orders = ({ display = {}, isTvDisplay = false }) => {
  const route = useRoute()
  const navigation = useNavigation()
  const isFocused = useIsFocused()
  const { width } = useWindowDimensions()
  const displayId = decodeURIComponent(route.params?.id || '')

  const peopleStore = useStore('people')
  const queuesStore = useStore('queues')
  const ordersStore = useStore('orders')
  const websocketStore = useStore('websocket')
  const runtimeDebugStore = useStore('runtime_debug')
  const { getters, actions } = queuesStore
  const runtimeDebugActions = runtimeDebugStore.actions
  const { messages: queueMessages } = getters
  const ordersActions = ordersStore.actions
  const ordersMessages = ordersStore?.getters?.messages
  const websocketStatus = websocketStore?.getters?.summary || {}
  const websocketConnected = Boolean(websocketStatus?.connected)
  const { currentCompany } = peopleStore.getters
  const { ppcColors } = useDisplayTheme()

  const [ordersPages, setOrdersPages] = useState({})
  const [isInitialOrdersLoading, setIsInitialOrdersLoading] = useState(false)
  const [deliveryMapPayload, setDeliveryMapPayload] = useState(null)
  const [deliveryMapLoading, setDeliveryMapLoading] = useState(false)
  const [deliveryMapError, setDeliveryMapError] = useState('')
  const [refreshDebug, setRefreshDebug] = useState({
    lastAt: null,
    lastSource: 'boot',
    lastDetail: 'startup',
  })
  const [dateFilterKey, setDateFilterKey] = useState(DEFAULT_DATE_FILTER_KEY)
  const [customDateRange, setCustomDateRange] = useState(createEmptyCustomDateRange)
  const [statusFilter, setStatusFilter] = useState(DEFAULT_DISPLAY_ORDER_STATUS_FILTER)
  const [pendingConferenceAutoPrintOrderIds, setPendingConferenceAutoPrintOrderIds] = useState([])
  const processedConferencePrintEventsRef = useRef(new Map())
  const ordersPagesRef = useRef({})
  const ordersTotalItemsRef = useRef(0)
  const ordersLoadingPagesRef = useRef(new Map())
  const ordersFeedGenerationRef = useRef(0)
  const currentDisplayType = normalizeDisplayType(display?.displayType || route.params?.displayType)
  const displayPresentation = useMemo(
    () => resolveDisplayPresentation(display),
    [display],
  )
  const tvMode = Boolean(isTvDisplay) || isTrackingDisplayType(currentDisplayType)
  const { item: currentDeviceConfig } = useStore('device_config').getters
  // Companies with Mercado Livre see the shipping conference by products only (ui-ppc#43).
  const productConferenceMode = useMercadoLivreConnected(
    currentCompany?.id,
    !tvMode && isConferenceDisplayType(currentDisplayType),
  )
  const marketplaceShipments = useMarketplaceShipments({
    companyId: currentCompany?.id,
    enabled: !tvMode && isFocused,
    labelPrintEnabled: isDisplayLabelPrintEnabled(currentDeviceConfig),
    // The conference header counts the pending shipments, not the display orders (ui-ppc#72).
    countEnabled: Boolean(productConferenceMode),
  })

  const effectiveWidth = useMemo(() => {
    const screenWidth = Number(Dimensions.get('screen')?.width || 0)
    return resolveResponsiveOrderViewportWidth(width, screenWidth)
  }, [width])

  const selectedDisplayId = useMemo(
    () => normalizeEntityId(display?.id || display?.['@id'] || displayId),
    [display, displayId],
  )

  const columns = useMemo(
    () => resolveResponsiveOrderColumns(effectiveWidth),
    [effectiveWidth],
  )

  const styles = useMemo(() => createStyles(ppcColors), [ppcColors])
  const useCompactTvStyles = false
  const orderProductsStyles = useMemo(() => ({
    itemRow: [
      styles.orderProductItemRow,
      useCompactTvStyles && styles.tvOrderProductItemRow,
    ],
    itemMainRow: styles.orderProductItemMainRow,
    itemContent: styles.orderProductItemContent,
    metaWrap: [
      styles.orderProductMetaWrap,
      useCompactTvStyles && styles.tvOrderProductMetaWrap,
    ],
    queueBadge: [
      styles.orderProductQueueBadge,
      useCompactTvStyles && styles.tvOrderProductQueueBadge,
    ],
    queueBadgeDot: [
      styles.orderProductQueueBadgeDot,
      useCompactTvStyles && styles.tvOrderProductQueueBadgeDot,
    ],
    queueBadgeText: [
      styles.orderProductQueueBadgeText,
      useCompactTvStyles && styles.tvOrderProductQueueBadgeText,
    ],
    priceRow: styles.orderProductPriceRow,
    text: [
      styles.orderProductText,
      useCompactTvStyles && styles.tvOrderProductText,
    ],
    subText: [
      styles.orderProductSubText,
      useCompactTvStyles && styles.tvOrderProductSubText,
    ],
    qtyText: styles.orderProductQtyText,
    statusMarker: styles.orderProductStatusMarker,
    groupWrap: [styles.groupWrap, useCompactTvStyles && styles.tvGroupWrap],
    groupTitlePill: [
      styles.groupTitlePill,
      useCompactTvStyles && styles.tvGroupTitlePill,
    ],
    groupTitle: [styles.groupTitle, useCompactTvStyles && styles.tvGroupTitle],
    groupItem: [styles.groupItem, useCompactTvStyles && styles.tvGroupItem],
    groupItemMainRow: styles.orderProductGroupItemRow,
    groupItemContent: styles.orderProductGroupItemContent,
    groupItemMetaWrap: [
      styles.orderProductGroupItemMetaWrap,
      useCompactTvStyles && styles.tvOrderProductGroupItemMetaWrap,
    ],
    groupItemText: [
      styles.groupItemText,
      useCompactTvStyles && styles.tvGroupItemText,
    ],
    groupItemMetaText: [
      styles.orderProductGroupItemMetaText,
      useCompactTvStyles && styles.tvOrderProductGroupItemMetaText,
    ],
    groupItemPriceText: [
      styles.orderProductGroupItemPriceText,
      useCompactTvStyles && styles.tvOrderProductGroupItemPriceText,
    ],
  }), [styles, useCompactTvStyles])
  const hasOrderFeedRefreshed = Boolean(refreshDebug.lastAt)

  const noteRefresh = useCallback((source, detail = '') => {
    const updatedAt = new Date().toISOString()
    setRefreshDebug({
      lastAt: updatedAt,
      lastSource: source || 'manual',
      lastDetail: detail || '',
    })
    runtimeDebugActions.setFooterEntry({
      key: 'screen-refresh',
      order: 20,
      updatedAt,
      lines: [
        `${global.t?.t('display', 'label', 'lastRefresh')}: ${formatDebugClock(updatedAt)} | ${global.t?.t('display', 'label', 'source')}: ${translateRefreshDebugToken(source || 'manual')}${detail ? ` (${formatRefreshDebugDetail(detail)})` : ''}`,
      ],
    })
  }, [runtimeDebugActions])

  useEffect(() => {
    return () => {
      runtimeDebugActions.clearFooterEntry('screen-refresh')
    }
  }, [runtimeDebugActions])

  const resetOrdersFeed = useCallback(() => {
    ordersFeedGenerationRef.current += 1
    ordersPagesRef.current = {}
    ordersTotalItemsRef.current = 0
    ordersLoadingPagesRef.current.clear()
    setOrdersPages({})
    setIsInitialOrdersLoading(false)
    processedConferencePrintEventsRef.current.clear()
    setPendingConferenceAutoPrintOrderIds([])
  }, [])

  const markProcessedConferencePrintKeys = useCallback(keys => {
    keys.forEach(key => {
      processedConferencePrintEventsRef.current.set(key, Date.now())

      if (
        processedConferencePrintEventsRef.current.size >
        MAX_PROCESSED_CONFERENCE_PRINT_EVENTS
      ) {
        const oldestKey = processedConferencePrintEventsRef.current.keys().next().value
        processedConferencePrintEventsRef.current.delete(oldestKey)
      }
    })
  }, [])

  // Warehouse x display x integration matrix (ui-ppc#55): loaded once per
  // display/company; a failed load keeps every order visible.
  const routingMatrixRef = useRef(null)
  const routingMatrixKeyRef = useRef('')
  const loadRoutingMatrix = useCallback(async () => {
    const key = `${currentCompany?.id || ''}:${displayId || ''}`
    if (routingMatrixKeyRef.current === key) return routingMatrixRef.current
    routingMatrixKeyRef.current = key
    try {
      routingMatrixRef.current = await fetchDisplayRouting(currentCompany.id, displayId)
    } catch {
      routingMatrixRef.current = null
    }
    return routingMatrixRef.current
  }, [currentCompany?.id, displayId])

  const loadOrdersPage = useCallback(async (page = 1, source = 'manual', detail = '') => {
    if (!displayId || !currentCompany?.id) return []

    const targetPage = Math.max(1, Number(page || 1))
    const requestGeneration = ordersFeedGenerationRef.current

    if (ordersLoadingPagesRef.current.get(targetPage) === requestGeneration) {
      return []
    }

    ordersLoadingPagesRef.current.set(targetPage, requestGeneration)

    if (targetPage === 1) {
      setIsInitialOrdersLoading(true)
    }

    try {
      const query = buildDisplayOrdersQueueQuery({
        companyId: currentCompany.id,
        dateFilterKey,
        customDateRange,
        statusFilter,
        page: targetPage,
      })

      if (!query) {
        return []
      }

      const response = await api.fetch('/orders', {
        params: query,
      })

      if (requestGeneration !== ordersFeedGenerationRef.current) {
        return []
      }

      const routingMatrix = await loadRoutingMatrix()
      const pageItems = extractCollectionItems(response).filter(order =>
        orderMatchesRouting(order, routingMatrix),
      )
      const totalItems = extractCollectionTotalItems(response)
      const nextPages = mergeOrdersPage(ordersPagesRef.current, targetPage, pageItems)

      ordersPagesRef.current = nextPages
      ordersTotalItemsRef.current = totalItems
      setOrdersPages(nextPages)
      noteRefresh(source, `page ${targetPage}${detail ? ` (${detail})` : ''}`)

      return pageItems
    } catch {
      if (requestGeneration === ordersFeedGenerationRef.current) {
        noteRefresh(source, `page ${targetPage} failed`)
      }

      return []
    } finally {
      if (ordersLoadingPagesRef.current.get(targetPage) === requestGeneration) {
        ordersLoadingPagesRef.current.delete(targetPage)

        if (targetPage === 1) {
          setIsInitialOrdersLoading(false)
        }
      }
    }
  }, [
    customDateRange,
    currentCompany?.id,
    displayId,
    loadRoutingMatrix,
    noteRefresh,
    dateFilterKey,
    statusFilter,
  ])

  const fetchDeliveryMapPayload = useCallback(async () => {
    if (!currentCompany?.id) return null

    const response = await api.fetch('orders-delivery-map', {
      params: {
        provider: `/people/${currentCompany.id}`,
      },
    })

    return getFirstResponseMember(response)
  }, [currentCompany?.id])

  const refreshOrders = useCallback(
    (source = 'manual', detail = '') => loadOrdersPage(1, source, detail),
    [loadOrdersPage],
  )
  const realtimeRefreshTimeoutRef = useRef(null)
  const refreshOrdersRef = useRef(refreshOrders)
  refreshOrdersRef.current = refreshOrders
  useEffect(() => () => clearTimeout(realtimeRefreshTimeoutRef.current), [])

  const refreshOrdersOnVisibility = useCallback(
    () => refreshOrders('visibility', 'browser-focus'),
    [refreshOrders],
  )

  useBrowserVisibilityRefresh(
    refreshOrdersOnVisibility,
    Boolean(isFocused && currentCompany?.id),
  )

  const loadMoreOrders = useCallback(() => {
    if (!hasMoreOrdersPages(ordersPagesRef.current, ordersTotalItemsRef.current)) {
      return
    }

    const nextPage = getNextOrdersPageNumber(ordersPagesRef.current)
    loadOrdersPage(nextPage, 'scroll', 'load-more')
  }, [loadOrdersPage])

  // The shipping conference leaves Mercado Livre Full out: its logistics belong to the marketplace (ui-ppc#31).
  const hideFulfillmentOrders = isConferenceDisplayType(currentDisplayType)
  const { sortedOrders, hiddenFulfillmentCount } = useMemo(() => {
    const loadedOrders = flattenOrdersPages(ordersPages)
    if (!Array.isArray(loadedOrders)) return { sortedOrders: [], hiddenFulfillmentCount: 0 }

    const visible = loadedOrders.filter(order => isDisplayVisibleOrder(order, statusFilter))
    if (!hideFulfillmentOrders) return { sortedOrders: visible, hiddenFulfillmentCount: 0 }

    const withoutFull = visible.filter(order => !isFulfillmentOrder(order))
    return {
      sortedOrders: withoutFull,
      hiddenFulfillmentCount: loadedOrders.filter(order => isFulfillmentOrder(order)).length,
    }
  }, [hideFulfillmentOrders, ordersPages, statusFilter])
  const tvTicketSlots = useMemo(
    () => buildTvTicketGridSlots(sortedOrders),
    [sortedOrders],
  )
  const tvTicketColumns = useMemo(
    () => resolveTvTicketGridColumns(tvTicketSlots.length),
    [tvTicketSlots.length],
  )

  const showSkeleton =
    isInitialOrdersLoading &&
    sortedOrders.length === 0 &&
    !(tvMode && hasOrderFeedRefreshed)

  useEffect(() => {
    if (!isFocused || !currentCompany?.id || !selectedDisplayId) {
      return undefined
    }

    resetOrdersFeed()
    refreshOrders('focus', 'screen-focus')
    return undefined
  }, [
    currentCompany?.id,
    dateFilterKey,
    customDateRange?.from,
    customDateRange?.to,
    isFocused,
    refreshOrders,
    resetOrdersFeed,
    selectedDisplayId,
    statusFilter,
  ])

  useEffect(() => {
    if (!isFocused || !currentCompany?.id || !selectedDisplayId) {
      return undefined
    }

    // Events refresh the list; this is only a slow safety recheck (no 20/30 s polling).
    const interval = setInterval(() => {
      refreshOrders('interval', 'safety-recheck')
    }, ORDERS_SAFETY_REFRESH_MS)

    return () => clearInterval(interval)
  }, [
    currentCompany?.id,
    isFocused,
    refreshOrders,
    selectedDisplayId,
  ])

  const previousRealtimeConnectedRef = useRef(websocketConnected)
  useEffect(() => {
    const wasConnected = previousRealtimeConnectedRef.current
    previousRealtimeConnectedRef.current = websocketConnected

    if (
      !shouldSyncOnRealtimeReconnect(wasConnected, websocketConnected) ||
      !isFocused ||
      !currentCompany?.id ||
      !selectedDisplayId
    ) {
      return
    }

    refreshOrders('socket', 'reconnected-sync')
  }, [
    currentCompany?.id,
    isFocused,
    refreshOrders,
    selectedDisplayId,
    websocketConnected,
  ])

  const listCount = sortedOrders.length
  const topCounterValue = resolveOrdersTopCounterValue(
    Math.max(0, Number(ordersTotalItemsRef.current || 0) - hiddenFulfillmentCount),
  )
  const headerDisplayTitle =
    String(
      display?.display ||
      global.t?.t('configs', 'title', 'displayDetails') ||
      'Display Details',
    ).trim() || 'Display Details'
  const shouldRenderDeliveryMap =
    tvMode && hasOrderFeedRefreshed && !showSkeleton && listCount === 0

  useLayoutEffect(() => {
    if (tvMode) {
      return undefined
    }

    navigation.setOptions({
      headerTitleAlign: 'left',
      headerTitle: () => (
        <View style={styles.headerTitleWrap}>
          <Text numberOfLines={1} style={styles.headerTitleText}>
            {headerDisplayTitle}
          </Text>
          {productConferenceMode ? (
            // Same source as the labels modal: shipped/cancelled/Full shipments leave without a scan (ui-ppc#72).
            <ShipmentHeaderCounter shipments={marketplaceShipments} />
          ) : (
            <View style={styles.headerCountBubble}>
              {isInitialOrdersLoading && listCount === 0 ? (
                <View style={styles.headerCountSkeleton} />
              ) : (
                <Text style={styles.headerCountText}>{topCounterValue}</Text>
              )}
            </View>
          )}
        </View>
      ),
    })

    return undefined
  }, [
    headerDisplayTitle,
    isInitialOrdersLoading,
    listCount,
    marketplaceShipments.summary,
    marketplaceShipments.summaryStatus,
    marketplaceShipments.retrySummary,
    navigation,
    productConferenceMode,
    styles,
    topCounterValue,
    tvMode,
  ])

  useEffect(() => {
    if (!shouldRenderDeliveryMap) {
      setDeliveryMapPayload(null)
      setDeliveryMapLoading(false)
      setDeliveryMapError('')
      return undefined
    }

    let cancelled = false

    setDeliveryMapLoading(true)
    setDeliveryMapError('')

    fetchDeliveryMapPayload()
      .then(payload => {
        if (cancelled) return
        setDeliveryMapPayload(payload)
      })
      .catch(() => {
        if (cancelled) return
        setDeliveryMapPayload(null)
        setDeliveryMapError(global.t?.t('display', 'message', 'unableLoadRecentDeliveries'))
      })
      .finally(() => {
        if (!cancelled) setDeliveryMapLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [fetchDeliveryMapPayload, shouldRenderDeliveryMap])

  const operationalInsightsFilters = useMemo(() => {
    if (!currentCompany?.id) return null

    const dateRange = getDateRange('today', null, {
      relativeMode: 'rolling',
      useCurrentMoment: true,
    })

    return {
      provider: `/people/${currentCompany.id}`,
      orderType: 'sale',
      ...(dateRange?.after ? { 'orderDate[after]': dateRange.after } : {}),
      ...(dateRange?.before ? { 'orderDate[before]': dateRange.before } : {}),
    }
  }, [currentCompany?.id])

  const selectedStatusLabel =
    DISPLAY_ORDER_STATUS_OPTIONS.find(option => option.key === statusFilter)?.label ||
    DISPLAY_ORDER_STATUS_OPTIONS[0].label

  const handleStatusFilterChange = useCallback(optionKey => {
    setStatusFilter(resolveDisplayOrderStatusFilter(optionKey))
    return true
  }, [])

  const hasQueueRefreshMessage = useMemo(
    () =>
      (Array.isArray(queueMessages) ? queueMessages : []).some(message =>
        isMessageForCompany(message, currentCompany?.id),
      ),
    [currentCompany?.id, queueMessages],
  )

  const hasOrderRefreshMessage = useMemo(
    () =>
      (Array.isArray(ordersMessages) ? ordersMessages : []).some(message =>
        isMessageForCompany(message, currentCompany?.id),
      ),
    [currentCompany?.id, ordersMessages],
  )

  useEffect(() => {
    const incomingMessages = (Array.isArray(ordersMessages) ? ordersMessages : [])
      .filter(message =>
        isMessageForCompany(message, currentCompany?.id) &&
        isRelevantConferenceAutoPrintMessage(message),
      )

    if (incomingMessages.length === 0) {
      return
    }

    const unseenMessages = incomingMessages
      .map(message => ({
        fingerprint: buildConferenceAutoPrintMessageFingerprint(message),
        orderId: parseEntityId(message?.order),
      }))
      .filter(entry => entry.fingerprint && entry.orderId)
      .filter(
        entry => !processedConferencePrintEventsRef.current.has(entry.fingerprint),
      )

    if (unseenMessages.length === 0) {
      return
    }

    markProcessedConferencePrintKeys(
      unseenMessages.map(entry => entry.fingerprint),
    )

    setPendingConferenceAutoPrintOrderIds(currentJobs => {
      let nextJobs = Array.isArray(currentJobs) ? [...currentJobs] : []

      unseenMessages.forEach(entry => {
        const matchedOrder = sortedOrders.find(
          order => parseEntityId(order?.id) === entry.orderId,
        )

        if (matchedOrder && isConferenceOrderPrinted(matchedOrder)) {
          return
        }

        nextJobs = appendPendingConferenceAutoPrintJob(nextJobs, entry.orderId)
      })

      return nextJobs
    })
  }, [currentCompany?.id, markProcessedConferencePrintKeys, ordersMessages, sortedOrders])

  useEffect(() => {
    if (!hasQueueRefreshMessage && !hasOrderRefreshMessage) {
      return
    }

    actions.setMessages(removeConsumedMessages(queueMessages, currentCompany?.id))
    ordersActions.setMessages(removeConsumedMessages(ordersMessages, currentCompany?.id))
    const refreshSources = [
      hasQueueRefreshMessage ? 'queues' : '',
      hasOrderRefreshMessage ? 'orders' : '',
    ].filter(Boolean)

    // Consuming the messages re-runs this effect: a cleanup here would cancel the reload it just scheduled.
    if (realtimeRefreshTimeoutRef.current) {
      clearTimeout(realtimeRefreshTimeoutRef.current)
    }
    realtimeRefreshTimeoutRef.current = setTimeout(() => {
      realtimeRefreshTimeoutRef.current = null
      refreshOrdersRef.current('socket', refreshSources.join('+'))
    }, 220)
  }, [
    actions,
    currentCompany?.id,
    hasOrderRefreshMessage,
    hasQueueRefreshMessage,
    ordersActions,
    ordersMessages,
    queueMessages,
  ])

  const renderOrderCard = useCallback(
    (itemOrRenderInfo, cardStyle = null) => {
      const compactMode = useCompactTvStyles
      const normalizedItem =
        itemOrRenderInfo?.item &&
        !itemOrRenderInfo?.order &&
        !itemOrRenderInfo?.products
          ? itemOrRenderInfo.item
          : itemOrRenderInfo

      const order = normalizedItem?.order || normalizedItem
      const statusVisual = getStatusVisual(order, ppcColors)
      const orderId = parseEntityId(order?.id)
      const visibleOrderProducts = Array.isArray(order?.orderProducts)
        ? order.orderProducts
        : []

      if (!tvMode) {
        return (
          <View
            key={normalizedItem?.key || `order-card-${orderId || 0}`}
            style={[
              styles.orderCard,
              cardStyle,
            ]}
          >
            <Pressable
              style={styles.orderCardPressable}
              onPress={() => {
                navigation.navigate('DisplayOrderConference', {
                  id: orderId,
                  displayId: parseEntityId(display?.id) || parseEntityId(displayId),
                  displayType: DISPLAY_TYPE_CONFERENCE,
                  kds: true,
                  hideBottomToolBar: true,
                  queueIdentificationMode: displayPresentation.queueIdentificationMode,
                  statusIndicatorMode: displayPresentation.statusIndicatorMode,
                  showUnitQuantity: displayPresentation.showUnitQuantity,
                  showGroupNames: displayPresentation.showGroupNames,
                })
              }}
            >
              <View
                style={[
                  styles.orderAccentBar,
                  { backgroundColor: statusVisual.textColor },
                ]}
              />
              <View style={styles.orderCardInner}>
                <OrderHeader
                  order={order}
                  isKds={false}
                  showPricing={false}
                  showWaitingTime={false}
                  metaText={order?.client?.name || ''}
                />
              </View>
            </Pressable>
          </View>
        )
      }

      const hasVisibleProducts = visibleOrderProducts.length > 0
      const orderItemsTotal = resolveOrderItemsTotal(
        visibleOrderProducts,
        order?.status?.color,
      )
      const productsContent = hasVisibleProducts ? (
        <View style={[styles.productsContent, compactMode && styles.tvProductsContent]}>
          {tvMode ? (
            <View style={styles.orderItemsHeader}>
              <Text style={styles.orderItemsHeaderText}>
                {`ITENS DO PEDIDO (${orderItemsTotal})`}
              </Text>
            </View>
          ) : null}
          <OrderProducts
            order={order}
            styles={orderProductsStyles}
            showDetails
            showDescriptions={!tvMode}
            showPricing={false}
            maxCards={tvMode ? null : 5}
            showHierarchyGuides={
              isConferenceDisplayType(currentDisplayType)
            }
            queueIdentificationMode={displayPresentation.queueIdentificationMode}
            statusIndicatorMode={displayPresentation.statusIndicatorMode}
            showUnitQuantity={displayPresentation.showUnitQuantity}
            showGroupNames={displayPresentation.showGroupNames}
          />
        </View>
      ) : null

      return (
        <View
          key={normalizedItem?.key || `order-card-${parseEntityId(order?.id) || 0}`}
          style={[
            styles.orderCard,
            cardStyle,
          ]}
        >
          <Pressable
            style={styles.orderCardPressable}
          >
            <View
              style={[
                styles.orderAccentBar,
                compactMode && styles.tvOrderAccentBar,
                { backgroundColor: statusVisual.textColor },
              ]}
            />
            <View style={[styles.orderCardInner, compactMode && styles.tvOrderCardInner]}>
              <OrderStackedTopBar
                order={order}
                isKds
                orderHeaderProps={{
                  showWaitingTime: false,
                  metaText: order?.client?.name || '',
                }}
                showActions={false}
                showBackButton={false}
              />

              {hasVisibleProducts && (
                <View style={[styles.productsWrap, compactMode && styles.tvProductsWrap]}>
                  {tvMode ? (
                    <TvAutoScrollView
                      enabled={tvMode}
                      style={styles.productsViewport}
                      contentContainerStyle={styles.productsScrollContent}
                    >
                      {productsContent}
                    </TvAutoScrollView>
                  ) : productsContent}
                </View>
              )}
            </View>
          </Pressable>
        </View>
      );
    },
    [
      display?.displayType,
      display?.id,
      displayId,
      displayPresentation,
      navigation,
      orderProductsStyles,
      ppcColors,
      route.params?.displayType,
      styles,
      tvMode,
      useCompactTvStyles,
    ],
  )
  const renderTvTicketSlot = useCallback(
    ({item}) => {
      if (!item?.order) {
        return <View style={[styles.orderCard, styles.tvTicketEmptySlot]} />
      }

      return renderOrderCard(item.order)
    },
    [renderOrderCard, styles],
  )

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      {pendingConferenceAutoPrintOrderIds.length > 0 ? (
        <DisplayConferenceAutoPrintDispatcher
          display={display}
          displayId={selectedDisplayId || display?.id || displayId}
          orderIds={pendingConferenceAutoPrintOrderIds}
          orderFilter={AUTO_PRINT_FILTER_NOT_FULL}
          onJobSettled={orderId => {
            setPendingConferenceAutoPrintOrderIds(currentJobs =>
              removePendingConferenceAutoPrintJob(currentJobs, orderId),
            )
          }}
        />
      ) : null}

      <EmbeddedCameraScanner
        deviceConfig={currentDeviceConfig}
        enabled={!tvMode && marketplaceShipments.canScan}
        onScan={marketplaceShipments.scanCode}
      />

      {productConferenceMode ? (
        <>
          <MarketplacePrintPanel shipments={marketplaceShipments} />
          <ShipmentCounterErrorNotice shipments={marketplaceShipments} />
          <ProductConferenceStage
            assistant
            shipments={marketplaceShipments}
            actions={(
              <>
                <View style={styles.headerIconActions}>
                  <MarketplaceLabelPrintButton shipments={marketplaceShipments} />
                  <CameraScanButton enabled={marketplaceShipments.canScan} facing={cameraFacingForDeviceConfig(currentDeviceConfig)} onScan={marketplaceShipments.scanCode} />
                </View>
              </>
            )}
          />
        </>
      ) : (
      <>
      {!tvMode && (
        <>
          <View style={styles.filtersCard}>
            <View style={styles.filtersRow}>
              <View style={styles.filterPeriodColumn}>
                <DateShortcutFilter
                  value={dateFilterKey}
                  onChange={setDateFilterKey}
                  customRange={customDateRange}
                  onCustomRangeChange={setCustomDateRange}
                  colors={ppcColors}
                  dense
                  labelCaption="Período"
                />
              </View>

              <View style={styles.filterOptionColumn}>
                <CompactFilterSelector
                  accentColor={ppcColors.accentInfo}
                  dense
                  active={statusFilter !== 'all'}
                  icon="filter"
                  label={selectedStatusLabel}
                  labelCaption="Status"
                  options={DISPLAY_ORDER_STATUS_OPTIONS}
                  selectedKey={statusFilter}
                  title="Status"
                  onSelect={handleStatusFilterChange}
                />
              </View>

              <View style={styles.headerIconActions}>
                <MarketplaceLabelPrintButton shipments={marketplaceShipments} />
                <CameraScanButton enabled={marketplaceShipments.canScan} facing={cameraFacingForDeviceConfig(currentDeviceConfig)} onScan={marketplaceShipments.scanCode} />
              </View>
            </View>
          </View>

          <MarketplaceShipmentsPanels shipments={marketplaceShipments} />

          <View style={styles.sectionTitleRow}>
            <View style={styles.sectionLine} />
            <Text style={styles.sectionTitle}>{global.t?.t('display', 'title', 'orderList')}</Text>
            <View style={styles.sectionLine} />
          </View>
        </>
      )}

      {showSkeleton ? (
        <View style={styles.skeletonWrap}>
          {[1, 2, 3].map(key => (
            <View key={`orders-skeleton-${key}`} style={styles.skeletonCard}>
              <View style={styles.skeletonHeader}>
                <View style={styles.skeletonIdentity}>
                  <View style={styles.skeletonCircle} />
                  <View style={styles.skeletonTitleWrap}>
                    <View style={[styles.skeletonLineFill, styles.skeletonTitle]} />
                    <View style={[styles.skeletonLineFill, styles.skeletonDate]} />
                  </View>
                </View>
                <View style={styles.skeletonStatus} />
              </View>
              <View style={styles.skeletonMetaRow}>
                <View style={styles.skeletonWait} />
                <View style={styles.skeletonPriceBlock}>
                  <View style={[styles.skeletonLineFill, styles.skeletonChannel]} />
                  <View style={[styles.skeletonLineFill, styles.skeletonAmount]} />
                </View>
              </View>
            </View>
          ))}
        </View>
      ) : tvMode ? (
        shouldRenderDeliveryMap ? (
          <View style={styles.tvMapStage}>
            <DisplayDeliveryMap
              payload={deliveryMapPayload}
              isLoading={deliveryMapLoading}
              error={deliveryMapError}
              ppcColors={ppcColors}
              tvMode={tvMode}
            />

            <OperationalInsightsDock
              filters={operationalInsightsFilters || null}
              ppcColors={ppcColors}
              periodLabel={global.t?.t('display', 'subtitle', 'today')}
            />
          </View>
        ) : (
          <FlatList
            data={tvTicketSlots}
            key={`tv-ticket-cols-${tvTicketColumns}`}
            numColumns={tvTicketColumns}
            keyExtractor={item => item.key}
            renderItem={renderTvTicketSlot}
            columnWrapperStyle={styles.tvColumnWrapper}
            contentContainerStyle={styles.tvTicketGrid}
            onEndReached={loadMoreOrders}
            onEndReachedThreshold={0.3}
          />
        )
      ) : (
        <FlatList
          data={sortedOrders}
          key={`orders-cols-${columns}`}
          numColumns={columns}
          keyExtractor={item => String(item.id)}
          renderItem={renderOrderCard}
          columnWrapperStyle={
            columns > 1
              ? styles.columnWrapper
              : null
          }
          contentContainerStyle={styles.list}
          onEndReached={loadMoreOrders}
          onEndReachedThreshold={0.3}
        />
      )}

      {!tvMode && (
        <RealtimeDebugBar
          companyId={currentCompany?.id}
          ppcColors={ppcColors}
          refreshState={refreshDebug}
          websocketStatus={websocketStatus}
        />
      )}
      </>
      )}
    </SafeAreaView>
  )
}

export default Orders
// TODO(store-first): quando este arquivo for mexido, mover a leitura para stores, remover api.fetch e evitar repassar dados em objetos quando o store ja resolver isso.
