// Pure rules of "Reconferir" on the picking display. No React, no requests.

/** What to check again: a package of "Embalados" (whole shipment) or a product of "Separados". */
export const recheckTargetOfPackage = item =>
  item?.orderId ? { orderId: item.orderId, name: item.products?.[0]?.name || item.externalCode || '' } : null

export const recheckTargetOfGroup = group =>
  group?.key && group.complete ? { key: group.key, name: group.name || '' } : null

/** Target of the open detail (`{key}` or `{packageKey}`); null for a product still to pick. */
export const recheckTargetOfSelection = (selection, { groups = [], packed = [] } = {}) => {
  if (!selection) return null
  return selection.key !== undefined
    ? recheckTargetOfGroup(groups.find(group => group.key === selection.key))
    : recheckTargetOfPackage(packed.find(item => item.key === selection.packageKey))
}

/** The packages scanned in this session, without the ones the API just sent back. */
export const withoutRechecked = (localPacked, orderIds) => {
  const back = new Set((Array.isArray(orderIds) ? orderIds : []).map(Number))
  return localPacked.filter(entry => !(entry.orderIds || []).some(id => back.has(Number(id))))
}

const ERROR_TEXTS = {
  recheck_not_allowed: 'recheckNotAllowed',
  already_shipped: 'recheckShipped',
  not_returnable: 'recheckShipped',
  cancelled: 'recheckCancelled',
}

/** Text key of a refusal answered by the API. */
export const recheckErrorText = error => ERROR_TEXTS[error?.body?.error] || 'recheckError'
