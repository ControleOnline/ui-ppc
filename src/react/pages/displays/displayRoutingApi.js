import {api} from '@controleonline/ui-common/src/api'
import {normalizeRoutingMatrix, routingSavePayload} from './displayRouting'

// Warehouse x display x integration matrix (ui-ppc#55, api-platform-queue#24).
const ROUTING_ENDPOINT = '/display-routing'

export const fetchDisplayRouting = async (providerId, displayId) =>
  normalizeRoutingMatrix(
    await api.fetch(ROUTING_ENDPOINT, {
      params: {provider_id: providerId, display_id: displayId || undefined},
    }),
  )

export const saveDisplayRouting = async (providerId, displayId, matrix) =>
  normalizeRoutingMatrix(
    await api.fetch(ROUTING_ENDPOINT, {
      method: 'PUT',
      body: routingSavePayload({providerId, displayId, matrix}),
    }),
  )
