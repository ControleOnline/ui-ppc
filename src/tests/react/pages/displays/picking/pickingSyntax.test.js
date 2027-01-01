// The picking screens import react-native, so their suites run inside app-community; here every file is at
// least parsed (JSX included), so a syntax error never reaches the app (ui-ppc#146, #147).
const fs = require('fs')
const path = require('path')

const toolsDir = process.env.JEST_TOOLS_DIR || path.resolve(__dirname, '../../../../../..')
const babel = require(require.resolve('@babel/core', { paths: [toolsDir] }))
const root = path.resolve(__dirname, '../../../../../react')
const files = [
  ...fs.readdirSync(path.join(root, 'pages/displays/picking/components')).filter(name => name.endsWith('.js')).map(name => path.join(root, 'pages/displays/picking/components', name)),
  path.join(root, 'pages/displays/picking/index.js'),
  path.join(root, 'pages/displays/picking/index.styles.js'),
  path.join(root, 'pages/displays/picking/usePickingStock.js'),
  path.join(root, 'pages/displays/picking/useProductRecord.js'),
  path.join(root, 'pages/displays/picking/usePickingRecheck.js'),
  path.join(root, 'pages/displays/picking/usePickingRealtimeReload.js'),
  path.join(root, 'pages/displays/orders/marketplace/MarketplaceLabelPrintPanel.js'),
  path.join(root, 'pages/displays/orders/marketplace/useMarketplaceShipments.js'),
  path.join(root, 'pages/displays/orders/marketplace/useSummaryRefresh.js'),
]

const read = file => fs.readFileSync(file, 'utf8')

describe('picking files parse', () => {
  it.each(files.map(file => [path.relative(root, file), file]))('%s', (_name, file) => {
    expect(() => babel.parseSync(read(file), {
      babelrc: false,
      configFile: false,
      filename: file,
      presets: [require.resolve('@babel/preset-react', { paths: [toolsDir] })],
      sourceType: 'module',
    })).not.toThrow()
  })
})

describe('picking screens (source contract)', () => {
  it('one print button, the printer icon beside the camera (ui-ppc#146, ui-ppc#162)', () => {
    const source = read(path.join(root, 'pages/displays/picking/index.js'))
    expect((source.match(/<MarketplaceLabelPrintButton/g) || []).length).toBe(1)
    expect(source).not.toMatch(/printLabelsTop/)
    expect(source.indexOf('<CameraScanButton')).toBeLessThan(source.indexOf('<MarketplaceLabelPrintButton'))
  })

  it('label printing runs in background and the modal shows the print queue (ui-ppc#162)', () => {
    const hook = read(path.join(root, 'pages/displays/orders/marketplace/useMarketplaceShipments.js'))
    const queued = hook.indexOf('onLabelPrintQueued?.(')
    expect(queued).toBeGreaterThan(0)
    // The request goes through the serial label queue (ui-ppc#166), never awaited by the tap.
    const request = hook.indexOf('labelQueueRef.current.run(')
    expect(request).toBeGreaterThan(0)
    // The message is only announced after the repeat guard accepted the request: one tap, one message (ui-ppc#22).
    expect(queued).toBeGreaterThan(request)
    expect(hook.indexOf('if (!queued) return true')).toBeLessThan(queued)
    expect(hook).not.toMatch(/await\s+(withLabelTimeout\(|labelQueueRef\.current\.run\()/)
    const panel = read(path.join(root, 'pages/displays/orders/marketplace/MarketplaceLabelPrintPanel.js'))
    expect(panel).toMatch(/<PrintQueueList/)
  })

  it('product, lookup, choice and unknown-code screens all have the "✕ Fechar" bar (ui-ppc#147)', () => {
    const product = read(path.join(root, 'pages/displays/picking/components/PickingProductScreen.js'))
    const consult = read(path.join(root, 'pages/displays/picking/components/PickingConsultScreen.js'))
    expect((product.match(/<ScreenBar/g) || []).length).toBe(2)
    expect((consult.match(/<ScreenBar/g) || []).length).toBe(2)
    expect(product).not.toMatch(/<Thumb[^>]*\bbig\b/)
    expect(consult).not.toMatch(/<Thumb[^>]*\bbig\b/)
  })

  it('keeps the price on one line on a phone card (ui-ppc#147 Design/UX)', () => {
    const consult = read(path.join(root, 'pages/displays/picking/components/PickingConsultScreen.js'))
    expect(consult).toMatch(/styles\.statValueMoney\][^>]*numberOfLines=\{1\}[^>]*>\{formatMoney\(product\.price\)\}/)
  })

  it('picking reads the summary on realtime events only, the hook stays under 500 lines (ui-ppc#207)', () => {
    const refresh = read(path.join(root, 'pages/displays/orders/marketplace/useSummaryRefresh.js'))
    expect(refresh).toContain('if (!refreshMs) return undefined')
    const hook = read(path.join(root, 'pages/displays/orders/marketplace/useMarketplaceShipments.js'))
    expect(hook).toContain('useSummaryRefresh({ active, reloadSummary, refreshMs: summaryRefreshMs })')
    expect(hook.split('\n').length).toBeLessThanOrEqual(500)
    expect(read(path.join(root, 'pages/displays/picking/index.js'))).toContain('summaryRefreshMs: 0')
  })
})
