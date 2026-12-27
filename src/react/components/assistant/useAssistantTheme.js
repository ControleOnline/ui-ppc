import { useMemo } from 'react'
import { useStore } from '@store'

import { useDisplayTheme } from '../../theme/displayTheme'

/**
 * Display theme plus the tokens the assistant prototype uses (app-community#2141): badge, button and link.
 * Only tokens of the company theme; a missing one falls back to another token, never to a literal colour.
 */
const useAssistantTheme = () => {
  const { ppcColors, currentCompany } = useDisplayTheme()
  const colors = useStore('theme')?.getters?.colors || {}
  const theme = useMemo(() => ({
    ...ppcColors,
    badgeBg: colors.badgeBackground || ppcColors.appBg,
    badgeText: colors.badgeText || ppcColors.textPrimary,
    buttonBg: colors.buttonBackground || ppcColors.accent,
    buttonText: colors.buttonText || ppcColors.onAccent,
    linkText: colors.linkText || ppcColors.accent,
    inputBorder: colors.inputBorder || ppcColors.border,
  }), [colors, ppcColors])
  return { theme, currentCompany }
}

export default useAssistantTheme
