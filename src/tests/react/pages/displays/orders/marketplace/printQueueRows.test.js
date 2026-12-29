const { describe, expect, it } = global

import { mergePrintQueueRows } from '../../../../../../react/pages/displays/orders/marketplace/printQueueRows'

const sending = { id: 'sent-a', registerDate: 'a', sending: true }
const confirmed = { id: 41, registerDate: 'b', status: 'pending', confirmedAt: 1000 }

describe('rows of the labels modal print queue (ui-ppc#170)', () => {
  it('shows a job being sent at once, before the API answers', () => {
    expect(mergePrintQueueRows(null, [sending], null)).toEqual([sending])
    expect(mergePrintQueueRows([], [sending], 5000)).toEqual([sending])
  })

  it('keeps a confirmed spool until a reload started after the confirmation succeeds', () => {
    expect(mergePrintQueueRows([], [confirmed], null)).toEqual([confirmed])
    expect(mergePrintQueueRows([], [confirmed], 999)).toEqual([confirmed])
  })

  it('drops a printed spool: the API deleted it, so it leaves the list and the count', () => {
    expect(mergePrintQueueRows([], [confirmed], 1000)).toEqual([])
    expect(mergePrintQueueRows([{ id: 7, status: 'pending' }], [confirmed, sending], 2000))
      .toEqual([{ id: 7, status: 'pending' }, sending])
  })

  it('does not repeat a spool the API already lists', () => {
    const api = [{ id: 41, status: 'pending', registerDate: 'c' }]
    expect(mergePrintQueueRows(api, [confirmed], null)).toEqual(api)
  })
})
