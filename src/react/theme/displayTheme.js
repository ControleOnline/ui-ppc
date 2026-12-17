import { useMemo } from 'react'
import { useStore } from '@store'
import { withOpacity } from '@controleonline/ui-layout/src/styles/branding'

/**
 * The only theme of the PPC screens (ui-ppc#49). The colours are the company's tokens, already resolved
 * by the app for the current light or dark mode. Nothing here decides the mode, reads a `-light`/`-dark`
 * key or invents a colour: a missing token is fixed in the company's theme.
 *
 * Background and text come from tokens of the same family (section/panel + cardText/textMuted), which
 * every theme defines for both modes. `accent`, `danger`, `success` and `warning` are readable on the
 * panel, so `onAccent` (the panel colour) is readable on top of any of them.
 */
export const buildDisplayTheme = (colors = {}) => {
  const cardBg = colors.panelBackground || colors.cardBackground
  const accent = colors.iconActive || colors.primary
  const textPrimary = colors.cardText || colors.textPrimary
  const textSecondary = colors.textMuted || colors.textSecondary
  const border = colors.panelBorder || colors.cardBorder
  const danger = colors.textDanger || colors.error
  const appBg = colors.sectionBackground || colors.pageBackground

  return {
    appBg,
    panelBg: cardBg,
    cardBg,
    cardBgSoft: appBg,
    modalBg: cardBg,
    overlay: colors.modalOverlay,
    shadow: colors.cardShadow,
    textPrimary,
    textSecondary,
    border,
    borderSoft: border,
    primary: colors.primary,
    accent,
    accentInfo: accent,
    onAccent: cardBg,
    success: colors.textSuccess || colors.success,
    warning: colors.textWarning || colors.warning,
    danger,
    // Names that ui-orders and ui-report read.
    dangerText: danger,
    dangerBg: appBg,
  }
}

/**
 * Translucent version of a theme colour. On the web the tokens are `var(--co-theme-*)`, and the app turns
 * them into `color-mix(...)`, which react-native-web discards: it only lets `var(...)` through. Hence the
 * mix goes as the fallback of a variable that does not exist.
 */
export const tint = (color, opacity) => {
  const value = withOpacity(color, opacity)
  return typeof value === 'string' && value.startsWith('color-mix(') ? `var(--ppc-tint, ${value})` : value
}

/**
 * Colour for the react-native-paper controls that do maths with it (ripple of IconButton and RadioButton)
 * and throw on `var(...)`: reads the current value of the theme variable. On native it is already the value.
 */
export const paperColor = color => {
  const name = typeof color === 'string' && typeof document !== 'undefined' ? /^var\((--[\w-]+)/.exec(color)?.[1] : null
  if (!name) return color
  return globalThis.getComputedStyle(document.documentElement).getPropertyValue(name).trim() || undefined
}

export const useDisplayTheme = () => {
  const colors = useStore('theme')?.getters?.colors
  const { currentCompany } = useStore('people')?.getters || {}
  const ppcColors = useMemo(() => buildDisplayTheme(colors || {}), [colors])

  return { ppcColors, currentCompany }
}
