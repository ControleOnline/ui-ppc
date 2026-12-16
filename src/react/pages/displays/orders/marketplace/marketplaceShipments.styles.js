import { useMemo } from 'react'
import { StyleSheet } from 'react-native'
import { withOpacity } from '@controleonline/ui-layout/src/styles/branding'
import { useDisplayTheme } from '@controleonline/ui-ppc/src/react/theme/displayTheme'

const createMarketplaceStyles = (ppcColors, brandColors) =>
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
      color: brandColors.white,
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
      borderColor: withOpacity(ppcColors.accent, 0.5),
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
      color: brandColors.white,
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
      color: brandColors.white,
      fontWeight: '700',
      fontSize: 14,
    },
    statusBox: {
      flexBasis: '100%',
      borderRadius: 8,
      padding: 10,
      backgroundColor: withOpacity(brandColors.success, 0.12),
    },
    statusText: {
      color: brandColors.success,
      fontSize: 14,
    },
    statusBoxError: {
      backgroundColor: withOpacity(brandColors.warning, 0.14),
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
      backgroundColor: withOpacity(brandColors.warning, 0.14),
    },
    alertText: {
      flex: 1,
      color: ppcColors.textPrimary,
      fontSize: 14,
    },
    cameraContainer: { flex: 1, backgroundColor: '#0F172A', padding: 16, gap: 12 },
    cameraTitle: { color: '#F8FAFC', fontSize: 18, fontWeight: '700', textAlign: 'center' },
    cameraFrame: { flex: 1, borderRadius: 12, overflow: 'hidden', backgroundColor: '#000000', justifyContent: 'center' },
    cameraMessage: { color: '#F8FAFC', fontSize: 15, textAlign: 'center', padding: 16 },
    cameraCloseButton: { minHeight: 48, borderRadius: 10, backgroundColor: '#F8FAFC', alignItems: 'center', justifyContent: 'center' },
    cameraCloseText: { color: '#0F172A', fontSize: 16, fontWeight: '700' },
    linkText: {
      color: ppcColors.accent,
      fontSize: 13,
      fontWeight: '600',
      textDecorationLine: 'underline',
    },
    alertBoxDanger: {
      borderWidth: 2,
      borderColor: brandColors.error || '#DC2626',
      backgroundColor: withOpacity(brandColors.error || '#DC2626', 0.12),
    },
    alertTextDanger: {
      fontSize: 18,
      fontWeight: '700',
      color: brandColors.error || '#DC2626',
    },
    packPanel: {
      borderRadius: 14,
      borderWidth: 3,
      borderColor: brandColors.success,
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
      color: brandColors.success,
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
      backgroundColor: withOpacity(brandColors.success, 0.12),
    },
    packInstructionText: {
      flex: 1,
      minWidth: 240,
      fontSize: 16,
      fontWeight: '600',
      color: brandColors.success,
    },
  })

export const useMarketplaceStyles = () => {
  const { ppcColors, brandColors } = useDisplayTheme()
  const styles = useMemo(
    () => createMarketplaceStyles(ppcColors, brandColors),
    [brandColors, ppcColors],
  )

  return { styles, brandColors }
}

export default createMarketplaceStyles
