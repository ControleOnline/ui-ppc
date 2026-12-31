const fs = require('fs')
const path = require('path')
const { modalInsetPadding } = require('../../../react/utils/modalInsets')

const read = file => fs.readFileSync(path.resolve(__dirname, '../../../react', file), 'utf8')

describe('modalInsetPadding (ui-ppc#80)', () => {
  it('adds the navigation bar and status bar insets to the base padding', () => {
    expect(modalInsetPadding({ top: 24, bottom: 48, left: 0, right: 0 })).toEqual({
      paddingTop: 40,
      paddingBottom: 64,
      paddingLeft: 16,
      paddingRight: 16,
    })
  })

  it('keeps the base padding where there are no insets (web)', () => {
    expect(modalInsetPadding(undefined, 12)).toEqual({
      paddingTop: 12,
      paddingBottom: 12,
      paddingLeft: 12,
      paddingRight: 12,
    })
  })

  it.each([
    'components/scanner/CameraScanModal.js',
    'pages/displays/orders/marketplace/MarketplaceLabelPrintPanel.js',
    'pages/displays/picking/components/PickingDetailModal.js',
    'pages/displays/picking/components/PickingSearchModal.js',
    'pages/displays/picking/components/PickingRecheckPicker.js',
  ])('%s respects the safe area', file => {
    expect(read(file)).toMatch(/style=\{\[styles\.(container|modalBackdrop), insetPadding\]\}/)
  })
})
