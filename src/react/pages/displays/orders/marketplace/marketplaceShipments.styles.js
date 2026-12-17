import { useMemo } from 'react'
import { StyleSheet } from 'react-native'
import { tint, useDisplayTheme } from '@controleonline/ui-ppc/src/react/theme/displayTheme'

const createMarketplaceStyles = ppcColors =>
  StyleSheet.create({
    printButton: {
      minHeight: 40,
      paddingHorizontal: 14,
      borderRadius: 10,
      backgroundColor: ppcColors.accent,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      alignSelf: 'stretch',
    },
    printButtonText: {
      color: ppcColors.onAccent,
      fontWeight: '700',
      fontSize: 14,
    },
    panelWrap: {
      marginHorizontal: 12,
      marginTop: 10,
    },
    printPanel: {
      borderRadius: 12,
      borderWidth: 2,
      borderColor: tint(ppcColors.accent, 0.5),
      backgroundColor: ppcColors.cardBg,
      padding: 16,
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'flex-end',
      gap: 16,
    },
    printSummary: {
      flexGrow: 1,
      flexBasis: 260,
      gap: 4,
    },
    title: {
      fontSize: 16,
      fontWeight: '700',
      color: ppcColors.textPrimary,
    },
    caption: {
      fontSize: 13,
      color: ppcColors.textSecondary,
    },
    optionGroup: {
      gap: 4,
    },
    optionRow: {
      flexDirection: 'row',
      gap: 6,
    },
    option: {
      minHeight: 40,
      paddingHorizontal: 12,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: ppcColors.borderSoft,
      backgroundColor: ppcColors.cardBg,
      justifyContent: 'center',
    },
    optionActive: {
      borderColor: ppcColors.accent,
      backgroundColor: ppcColors.accent,
    },
    optionText: {
      color: ppcColors.textPrimary,
      fontSize: 14,
    },
    optionTextActive: {
      color: ppcColors.onAccent,
      fontWeight: '700',
    },
    actionsRow: {
      flexDirection: 'row',
      gap: 6,
    },
    secondaryButton: {
      minHeight: 44,
      paddingHorizontal: 14,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: ppcColors.borderSoft,
      backgroundColor: ppcColors.cardBg,
      justifyContent: 'center',
    },
    secondaryButtonText: {
      color: ppcColors.textPrimary,
      fontSize: 14,
    },
    primaryButton: {
      minHeight: 44,
      paddingHorizontal: 16,
      borderRadius: 10,
      backgroundColor: ppcColors.accent,
      justifyContent: 'center',
      alignItems: 'center',
    },
    primaryButtonDisabled: {
      backgroundColor: ppcColors.border,
    },
    primaryButtonText: {
      color: ppcColors.onAccent,
      fontWeight: '700',
      fontSize: 14,
    },
    statusBox: {
      flexBasis: '100%',
      borderRadius: 8,
      padding: 10,
      backgroundColor: tint(ppcColors.success, 0.12),
    },
    statusText: {
      color: ppcColors.success,
      fontSize: 14,
    },
    statusBoxError: {
      backgroundColor: tint(ppcColors.warning, 0.14),
    },
    statusTextError: {
      color: ppcColors.textPrimary,
    },
    alertBox: {
      borderRadius: 10,
      padding: 12,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      backgroundColor: tint(ppcColors.warning, 0.14),
    },
    alertText: {
      flex: 1,
      color: ppcColors.textPrimary,
      fontSize: 14,
    },
    cameraContainer: { flex: 1, backgroundColor: ppcColors.appBg, padding: 16, gap: 12 },
    cameraTitle: { color: ppcColors.textPrimary, fontSize: 18, fontWeight: '700', textAlign: 'center' },
    cameraFrame: { flex: 1, borderRadius: 12, overflow: 'hidden', backgroundColor: ppcColors.cardBg, justifyContent: 'center' },
    cameraMessage: { color: ppcColors.textPrimary, fontSize: 15, textAlign: 'center', padding: 16 },
    cameraCloseButton: { minHeight: 48, borderRadius: 10, backgroundColor: ppcColors.accent, alignItems: 'center', justifyContent: 'center' },
    cameraCloseText: { color: ppcColors.onAccent, fontSize: 16, fontWeight: '700' },
    linkText: {
      color: ppcColors.accent,
      fontSize: 13,
      fontWeight: '600',
      textDecorationLine: 'underline',
    },
    alertBoxDanger: {
      borderWidth: 2,
      borderColor: ppcColors.danger,
      backgroundColor: tint(ppcColors.danger, 0.12),
    },
    alertTextDanger: {
      fontSize: 18,
      fontWeight: '700',
      color: ppcColors.danger,
    },
    packPanel: {
      borderRadius: 14,
      borderWidth: 3,
      borderColor: ppcColors.success,
      backgroundColor: ppcColors.cardBg,
      padding: 20,
      gap: 16,
    },
    packHeader: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 8,
    },
    packHeaderTitle: {
      fontSize: 14,
      fontWeight: '700',
      color: ppcColors.success,
    },
    packHeaderProgress: {
      fontSize: 14,
      color: ppcColors.textPrimary,
    },
    packProduct: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: 24,
    },
    packPhoto: {
      width: 220,
      height: 220,
      borderRadius: 14,
      backgroundColor: ppcColors.cardBgSoft,
      overflow: 'hidden',
    },
    packPhotoImage: {
      width: '100%',
      height: '100%',
    },
    packInfo: {
      flexGrow: 1,
      flexBasis: 280,
      gap: 8,
    },
    packQuantity: {
      fontSize: 44,
      lineHeight: 48,
      fontWeight: '700',
      color: ppcColors.accent,
    },
    packName: {
      fontSize: 30,
      lineHeight: 36,
      fontWeight: '700',
      color: ppcColors.textPrimary,
    },
    packVariation: {
      fontSize: 20,
      color: ppcColors.textPrimary,
    },
    packInstruction: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
      borderRadius: 10,
      paddingHorizontal: 14,
      paddingVertical: 12,
      backgroundColor: tint(ppcColors.success, 0.12),
    },
    packInstructionText: {
      flex: 1,
      minWidth: 240,
      fontSize: 16,
      fontWeight: '600',
      color: ppcColors.success,
    },
  })

export const useMarketplaceStyles = () => {
  const { ppcColors } = useDisplayTheme()
  const styles = useMemo(
    () => createMarketplaceStyles(ppcColors),
    [ppcColors],
  )

  return { styles, ppcColors }
}

export default createMarketplaceStyles
