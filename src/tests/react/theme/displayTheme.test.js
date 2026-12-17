const fs = require('fs')
const path = require('path')
const { describe, expect, it, afterEach } = global

jest.mock('@store', () => ({ useStore: () => ({ getters: {} }) }))
jest.mock('@controleonline/ui-layout/src/styles/branding', () => ({
  withOpacity: (value, opacity) =>
    String(value).startsWith('var(') ? `color-mix(in srgb, ${value} ${opacity * 100}%, transparent)` : `rgba(${opacity})`,
}))

const { buildDisplayTheme, paperColor, tint } = require('@controleonline/ui-ppc/src/react/theme/displayTheme')

describe('displayTheme (ui-ppc#49)', () => {
  afterEach(() => {
    delete global.document
    delete global.getComputedStyle
  })

  it('takes background and text from the same family of company tokens', () => {
    const theme = buildDisplayTheme({
      panelBackground: 'panel', sectionBackground: 'section', cardText: 'text', textMuted: 'muted', panelBorder: 'border',
      iconActive: 'accent', textDanger: 'danger', textSuccess: 'success',
      cardBackground: 'no', textPrimary: 'no', textSecondary: 'no', cardBorder: 'no', pageBackground: 'no',
    })
    expect(theme).toMatchObject({
      appBg: 'section', cardBg: 'panel', panelBg: 'panel', modalBg: 'panel', textPrimary: 'text', textSecondary: 'muted',
      border: 'border', accent: 'accent', onAccent: 'panel', danger: 'danger', success: 'success',
    })
  })

  it('does not invent colours nor read the old ppc-* and light/dark keys', () => {
    const theme = buildDisplayTheme({ 'ppc-card-bg-light': '#123456', 'panelBackground-dark': '#123456' })
    expect(Object.values(theme).filter(Boolean)).toEqual([])
  })

  it('keeps the translucent colours on the web, where react-native-web only lets var() through', () => {
    expect(tint('var(--co-theme-error)', 0.1)).toBe(
      'var(--ppc-tint, color-mix(in srgb, var(--co-theme-error) 10%, transparent))',
    )
    expect(tint('#B34024', 0.1)).toBe('rgba(0.1)')
  })

  it('gives react-native-paper the value of the variable', () => {
    const variables = { '--co-theme-iconActive': ' #8E321D' }
    global.document = { documentElement: {} }
    global.getComputedStyle = () => ({ getPropertyValue: name => variables[name] || '' })
    expect(paperColor('var(--co-theme-iconActive)')).toBe('#8E321D')
    expect(paperColor('#8E321D')).toBe('#8E321D')
  })

  it('has no literal colour in the PPC screens', () => {
    const allowed = /(productVariations|pickingRules|DisplayDeliveryMap\.(shared|styles))\.js$/
    const root = path.resolve(__dirname, '../../../react')
    const found = fs.readdirSync(root, { recursive: true })
      .map(String)
      .filter(file => file.endsWith('.js') && !allowed.test(file))
      .filter(file => /['"]#[0-9A-Fa-f]{3,8}['"]|rgba?\(\s*\d/.test(fs.readFileSync(path.join(root, file), 'utf8')))
    expect(found).toEqual([])
  })
})
