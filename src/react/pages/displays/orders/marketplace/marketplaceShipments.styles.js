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
    // Print options in a modal (app-community#2057) instead of a panel pushed into the screen.
    modalBackdrop: {
      flex: 1,
      backgroundColor: ppcColors.overlay || tint(ppcColors.appBg, 0.85),
      alignItems: 'center',
      justifyContent: 'center',
      padding: 16,
    },
    modalDismissArea: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
    },
    printModalCard: {
      width: '100%',
      maxWidth: 560,
      flexDirection: 'column',
      // printPanel wraps; a wrapping column sizes each line to its widest child (alignContent flex-start),
      // so the stacked phone options stopped at the summary width instead of the card (ui-ppc#114 QA).
      flexWrap: 'nowrap',
      alignItems: 'stretch',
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
    // Inside the column-direction modal card, flexBasis would become a 260 px height and leave
    // a blank gap above the empty-state notice (ui-ppc#116 QA retest), so the summary keeps its content size.
    printModalSummary: {
      flexGrow: 0,
      flexBasis: 'auto',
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
    // Options wrap on a 360 px phone and a long printer name is cut inside its button (ui-ppc#114).
    optionRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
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
      maxWidth: '100%',
    },
    // Phone: one option per row, full width (ui-ppc#114); the text is still cut inside the button.
    optionStacked: {
      width: '100%',
    },
    // "Impressora deste aparelho: <nome>" is information only, never a button (ui-ppc#114).
    devicePrinterCard: {
      borderRadius: 8,
      borderWidth: 1,
      borderColor: ppcColors.borderSoft,
      paddingHorizontal: 12,
      paddingVertical: 10,
      maxWidth: '100%',
    },
    optionActive: {
      borderColor: ppcColors.accent,
      backgroundColor: ppcColors.accent,
    },
    optionText: {
      color: ppcColors.textPrimary,
      fontSize: 14,
      flexShrink: 1,
    },
    optionTextActive: {
      color: ppcColors.onAccent,
      fontWeight: '700',
    },
    actionsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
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
    // Readable disabled label (contrast >= 4.5:1 on the border grey): primary text, not onAccent.
    primaryButtonTextDisabled: {
      color: ppcColors.textPrimary,
    },
    emptyNotice: {
      borderRadius: 10,
      padding: 14,
      gap: 4,
      backgroundColor: ppcColors.cardBg,
      borderWidth: 1,
      borderColor: ppcColors.border,
    },
    emptyNoticeTitle: {
      color: ppcColors.textPrimary,
      fontSize: 16,
      fontWeight: '700',
    },
    emptyNoticeText: {
      color: ppcColors.textSecondary,
      fontSize: 14,
    },
    primaryButtonText: {
      color: ppcColors.onAccent,
      fontWeight: '700',
      fontSize: 14,
    },
    // The modal card is a column: flexBasis '100%' became the full card height and pushed the
    // success message past the card bottom (ui-ppc#170 Design/UX). alignItems stretch keeps full width.
    statusBox: {
      flexBasis: 'auto',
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
