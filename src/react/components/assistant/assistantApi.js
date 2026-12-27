import { api } from '@controleonline/ui-common/src/api'

// Product assistant API, api-platform-integration#564 (app-community#2141).
const ENDPOINT = '/product-assistant'

/** Assistant settings of a company + app, already merged with the defaults on the server. */
export const fetchAssistantSettings = (companyId, app) =>
  api.fetch(`${ENDPOINT}/settings`, { params: { company_id: companyId, app } })

export const saveAssistantSettings = payload =>
  api.fetch(`${ENDPOINT}/settings`, { method: 'PUT', body: payload })

/** `{found: true, product, stock, purchased, suggestion, ...}` | `{found: false, reason, code}`. */
export const scanAssistantCode = (companyId, code, app) =>
  api.fetch(`${ENDPOINT}/scan`, { params: { company_id: companyId, code, app } })
