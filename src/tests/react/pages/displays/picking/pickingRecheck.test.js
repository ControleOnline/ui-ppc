const fs = require('fs')
const path = require('path')
const {
  recheckChoices,
  recheckErrorText,
  recheckTargetOfGroup,
  recheckTargetOfPackage,
  recheckTargetOfSelection,
  withoutRechecked,
} = require('../../../../../react/pages/displays/picking/pickingRecheck')
const { isDisplayPickingRecheckAllowed } = require('../../../../../react/pages/displays/orders/marketplace/labelPrintSetting')

const group = { key: '1:', name: 'Hub', complete: true }
const item = { key: 's1', orderId: 7, orderIds: [7, 8], products: [{ name: 'Cabo' }] }

describe('Reconferir', () => {
  it('is allowed unless the display turns it off', () => {
    expect(isDisplayPickingRecheckAllowed(null)).toBe(true)
    expect(isDisplayPickingRecheckAllowed({ configs: '{}' })).toBe(true)
    expect(isDisplayPickingRecheckAllowed({ configs: { 'display-picking-allow-recheck': '1' } })).toBe(true)
    expect(isDisplayPickingRecheckAllowed({ configs: '{"display-picking-allow-recheck":"0"}' })).toBe(false)
  })

  it('targets a packed shipment or a picked product, never one still to pick', () => {
    expect(recheckTargetOfPackage(item)).toEqual({ orderId: 7, name: 'Cabo' })
    expect(recheckTargetOfPackage({ ...item, orderId: null })).toBeNull()
    // A parcel the driver already collected cannot go back to "A separar" (CON-1814).
    expect(recheckTargetOfPackage({ ...item, left: true })).toBeNull()
    expect(recheckTargetOfGroup(group)).toEqual({ key: '1:', name: 'Hub' })
    expect(recheckTargetOfGroup({ ...group, complete: false })).toBeNull()
    const lists = { groups: [group], packed: [item] }
    expect(recheckTargetOfSelection({ key: '1:' }, lists)).toEqual({ key: '1:', name: 'Hub' })
    expect(recheckTargetOfSelection({ packageKey: 's1', index: 0 }, lists)).toEqual({ orderId: 7, name: 'Cabo' })
    expect(recheckTargetOfSelection(null, lists)).toBeNull()
  })

  it('drops the session packages the API sent back', () => {
    expect(withoutRechecked([item, { orderIds: [9] }], [8])).toEqual([{ orderIds: [9] }])
  })

  it('names the refusal', () => {
    expect(recheckErrorText({ body: { error: 'already_shipped' } })).toBe('recheckShipped')
    expect(recheckErrorText({ body: { error: 'recheck_not_allowed' } })).toBe('recheckNotAllowed')
    expect(recheckErrorText(new Error('network'))).toBe('recheckError')
  })

  it('calls the API only from the confirmation', () => {
    const read = name => fs.readFileSync(path.resolve(__dirname, '../../../../../react/pages/displays/picking', name), 'utf8')
    expect(read('usePickingRecheck.js')).toMatch(/return \{ target, saving, ask: setTarget, cancel, confirm \}/)
    expect(read('components/PickingRecheckConfirm.js')).toMatch(/onPress=\{recheck\.confirm\}/)
    expect(read('components/PickingListScreen.js')).not.toMatch(/recheckPicking/)
  })
})

describe('header "Reconferir"', () => {
  it('offers the packed shipments and the picked products only', () => {
    const choices = recheckChoices({ groups: [group, { key: '2:', complete: false }], packed: [item] })
    expect(choices.map(choice => choice.id)).toEqual(['packed-s1', 'picked-1:'])
  })
})
