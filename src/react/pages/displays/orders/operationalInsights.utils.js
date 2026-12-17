const normalizeText = value => String(value || '').trim()

export const extractOperationalInsightsPayload = response => {
  const summary = response?.summary

  if (summary?.operationalInsights) {
    return summary.operationalInsights
  }

  if (summary?.report?.operationalInsights) {
    return summary.report.operationalInsights
  }

  if (summary?.report) {
    return summary.report
  }

  if (summary) {
    return summary
  }

  if (response?.operationalInsights) {
    return response.operationalInsights
  }

  if (response?.report?.operationalInsights) {
    return response.report.operationalInsights
  }

  if (response?.report) {
    return response.report
  }

  return null
}

export const extractOperationalInsightPayload = (response, insightKey) => {
  const payload = extractOperationalInsightsPayload(response)
  const normalizedInsightKey = normalizeText(insightKey)

  if (!payload || '' === normalizedInsightKey) {
    return payload
  }

  if (Array.isArray(payload)) {
    return payload
  }

  if (payload?.[normalizedInsightKey] !== undefined) {
    return payload[normalizedInsightKey]
  }

  if (payload?.operationalInsights?.[normalizedInsightKey] !== undefined) {
    return payload.operationalInsights[normalizedInsightKey]
  }

  if (payload?.report?.operationalInsights?.[normalizedInsightKey] !== undefined) {
    return payload.report.operationalInsights[normalizedInsightKey]
  }

  return payload
}

export const buildOperationalInsightsSlides = ({
  periodLabel = global.t?.t('display', 'subtitle', 'today'),
  colors = {},
} = {}) => [
  {
    key: 'totals',
    insightKey: 'totals',
    type: 'kpi',
    title: global.t?.t('display', 'title', 'operationalSummary'),
    subtitle: periodLabel,
    accentColor: colors.accentInfo,
    iconName: 'chart-box-outline',
  },
  {
    key: 'apps',
    insightKey: 'apps',
    type: 'ranking',
    title: global.t?.t('display', 'title', 'salesByApp'),
    subtitle: global.t?.t('display', 'subtitle', 'ordersAndUnits'),
    accentColor: colors.accentInfo,
    iconName: 'cellphone-link',
    valueKey: 'units',
    valueLabel: global.t?.t('display', 'label', 'units'),
    secondaryKey: 'orders',
    secondaryLabel: global.t?.t('display', 'label', 'orders'),
    limit: 5,
  },
  {
    key: 'displays',
    insightKey: 'displays',
    type: 'ranking',
    title: global.t?.t('display', 'title', 'entriesByDisplay'),
    subtitle: global.t?.t('display', 'subtitle', 'queueAndUnits'),
    accentColor: colors.success,
    iconName: 'monitor-dashboard',
    valueKey: 'units',
    valueLabel: global.t?.t('display', 'label', 'units'),
    secondaryKey: 'queueCount',
    secondaryLabel: global.t?.t('display', 'label', 'entries'),
    limit: 5,
  },
  {
    key: 'products',
    insightKey: 'products',
    type: 'ranking',
    title: global.t?.t('display', 'title', 'topSellingProducts'),
    subtitle: global.t?.t('display', 'subtitle', 'topItemsInPeriod'),
    accentColor: colors.warning,
    iconName: 'food',
    valueKey: 'units',
    valueLabel: global.t?.t('display', 'label', 'units'),
    secondaryKey: 'orders',
    secondaryLabel: global.t?.t('display', 'label', 'orders'),
    limit: 5,
  },
  {
    key: 'daily',
    insightKey: 'daily',
    type: 'trend',
    title: global.t?.t('display', 'title', 'productsPerDay'),
    subtitle: periodLabel,
    accentColor: colors.accent,
    iconName: 'chart-line',
    valueKey: 'units',
    limit: 10,
  },
  {
    key: 'abc',
    insightKey: 'abc',
    type: 'abc',
    title: global.t?.t('display', 'title', 'abcCurve'),
    subtitle: global.t?.t('display', 'subtitle', 'shareByItem'),
    accentColor: colors.success,
    iconName: 'chart-areaspline',
    valueKey: 'units',
    limit: 5,
  },
]
