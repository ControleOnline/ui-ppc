const { describe, expect, it } = global

const { resolveLabelPanelState } = require('../../../../../../react/pages/displays/orders/marketplace/labelPanelState')

describe('resolveLabelPanelState (ui-ppc#146)', () => {
  it('pending labels: both choices, "Só as não impressas" counts the unprinted', () => {
    const panel = resolveLabelPanelState({ summary: { total: 5, unprinted: 2 }, selection: 'unprinted' })
    expect(panel).toMatchObject({ empty: false, reprintOnly: false, selection: 'unprinted', count: 2 })
    expect(panel.selectionKeys).toEqual(['unprinted', 'all'])
    expect(resolveLabelPanelState({ summary: { total: 5, unprinted: 2 }, selection: 'all' }).count).toBe(5)
  })

  it('every label of today printed: reprint "Todas" instead of a dead end', () => {
    const panel = resolveLabelPanelState({ summary: { total: 4, unprinted: 0 }, selection: 'unprinted' })
    expect(panel).toMatchObject({ empty: false, reprintOnly: true, selection: 'all', count: 4 })
    expect(panel.selectionKeys).toEqual(['all'])
  })

  it('the printer lock never blocks the reprint (separate locks, Kim 27/12)', () => {
    for (const printerChangeAllowed of [false, true]) {
      const panel = resolveLabelPanelState({ summary: { total: 3, unprinted: 0 }, printerChangeAllowed })
      expect(panel.reprintOnly).toBe(true)
      expect(panel.count).toBe(3)
      expect(panel.canChoosePrinter).toBe(printerChangeAllowed)
    }
  })

  it('no shipment today: only the notice', () => {
    expect(resolveLabelPanelState({ summary: { total: 0, unprinted: 0 } })).toMatchObject({ empty: true, reprintOnly: false, count: 0 })
    // While printing the modal never flips to the empty notice.
    expect(resolveLabelPanelState({ summary: { total: 0, unprinted: 0 }, loading: true }).empty).toBe(false)
  })
})
