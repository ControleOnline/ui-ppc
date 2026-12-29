import { StyleSheet } from 'react-native'
import { tint } from '@controleonline/ui-ppc/src/react/theme/displayTheme'

// Picking display (ui-ppc#41). Colours come from the display theme.
// Sizes are for a tablet or a PC 1–2 m away.
const createStyles = ppcColors => {
  const accent = ppcColors.accent
  const success = ppcColors.success
  const danger = ppcColors.danger
  const warning = ppcColors.warning
  const text = ppcColors.textPrimary
  const muted = ppcColors.textSecondary

  return StyleSheet.create({
    container: { flex: 1, backgroundColor: ppcColors.appBg },
    header: {
      minHeight: 72, paddingHorizontal: 24, paddingVertical: 10, backgroundColor: ppcColors.panelBg,
      borderBottomWidth: 1, borderBottomColor: ppcColors.border, flexDirection: 'row', alignItems: 'center',
      flexWrap: 'wrap', gap: 12,
    },
    headerTitleWrap: { flex: 1, minWidth: 240, gap: 2 },
    headerTitle: { fontSize: 22, fontWeight: '800', color: text },
    headerSubtitle: { fontSize: 13, color: muted },
    pill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: tint(accent, 0.1) },
    pillText: { fontSize: 15, fontWeight: '700', color: accent },
    pillSuccess: { backgroundColor: tint(success, 0.12) },
    pillSuccessText: { color: success },
    pillNeutral: { backgroundColor: tint(muted, 0.1) },
    pillNeutralText: { color: muted, fontWeight: '600', fontSize: 14 },

    body: { flexDirection: 'row', gap: 20, padding: 20, flexWrap: 'wrap', width: '100%', maxWidth: '100%' },
    pendingColumn: { flexGrow: 3, flexShrink: 1, flexBasis: 560, minWidth: 0, maxWidth: '100%', gap: 10 },
    // Card grid of the three lists: one virtualised list, `columns` cards per row.
    listContent: { padding: 16, gap: 12 },
    cardRow: { flexDirection: 'row', alignItems: 'stretch', gap: 12 },
    cardCell: { flex: 1, minWidth: 0 },
    card: { flex: 1, flexDirection: 'column', flexWrap: 'nowrap', alignItems: 'stretch', justifyContent: 'space-between' },
    cardMain: { flexBasis: 'auto', flexGrow: 0 },
    cardFooter: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
    headerRecheck: {
      height: 36, paddingHorizontal: 10, borderRadius: 8, borderWidth: 1, borderColor: ppcColors.border,
      backgroundColor: ppcColors.cardBg, alignItems: 'center', justifyContent: 'center',
    },
    sectionHeader: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: 4, columnGap: 12, minWidth: 0 },
    sectionTitle: { fontSize: 18, fontWeight: '800', color: text, flexShrink: 1 },
    sectionHint: { fontSize: 14, color: muted, flexShrink: 1, minWidth: 0 },

    packBadge: { alignSelf: 'flex-start', gap: 2, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, backgroundColor: tint(warning, 0.15) },
    packBadgeText: { fontSize: 13, fontWeight: '800', color: warning },
    labelButton: {
      paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1,
      borderColor: ppcColors.border, backgroundColor: ppcColors.panelBg,
    },
    topActions: {
      flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16, paddingVertical: 8, maxWidth: '100%',
      backgroundColor: ppcColors.panelBg, borderBottomWidth: 1, borderBottomColor: ppcColors.border,
    },
    topPrintButton: {
      minHeight: 44, paddingHorizontal: 16, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
      backgroundColor: tint(accent, 0.1), borderWidth: 1, borderColor: accent, maxWidth: '100%',
    },
    topPrintButtonText: { fontSize: 15, fontWeight: '700', color: accent, flexShrink: 1 },
    labelButtonText: { fontSize: 14, fontWeight: '700', color: text },

    row: {
      flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12, padding: 12, borderRadius: 12,
      backgroundColor: ppcColors.cardBg, borderWidth: 1, borderColor: ppcColors.border, minWidth: 0, maxWidth: '100%',
    },
    thumb: {
      width: 64, height: 64, borderRadius: 10, backgroundColor: tint(accent, 0.1), overflow: 'hidden',
      alignItems: 'center', justifyContent: 'center',
    },
    thumbImage: { width: '100%', height: '100%' },
    thumbInitial: { fontSize: 26, fontWeight: '800', color: accent },
    rowMain: { flexDirection: 'row', alignItems: 'center', gap: 12, flexGrow: 1, flexShrink: 1, flexBasis: 320, minWidth: 0 },
    qtyBadge: {
      minWidth: 64, height: 64, borderRadius: 10, borderWidth: 1, borderColor: ppcColors.border,
      alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6,
    },
    qtyBadgeAlert: { backgroundColor: tint(danger, 0.12), borderWidth: 3, borderColor: danger },
    qtyText: { fontSize: 36, fontWeight: '700', color: text },
    qtyTextAlert: { fontWeight: '900', color: danger },
    rowInfo: { flexGrow: 1, flexShrink: 1, flexBasis: 180, minWidth: 0, gap: 6 },
    rowName: { fontSize: 18, fontWeight: '700', color: text, flexShrink: 1, minWidth: 0 },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
    chip: {
      flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 3,
      borderRadius: 999, backgroundColor: tint(muted, 0.1),
    },
    chipText: { fontSize: 14, fontWeight: '600', color: text, flexShrink: 1 },
    swatch: { width: 12, height: 12, borderRadius: 999, borderWidth: 1, borderColor: tint(muted, 0.4) },
    meta: { fontSize: 13, color: muted, flexShrink: 1, minWidth: 0 },
    progressTrack: { height: 6, borderRadius: 999, backgroundColor: tint(accent, 0.12), overflow: 'hidden' },
    progressFill: { height: 6, borderRadius: 999, backgroundColor: accent },
    rowCount: { alignItems: 'flex-end', flexShrink: 1, minWidth: 0, gap: 2 },
    rowActions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'flex-end', gap: 8, flexShrink: 1, minWidth: 0, maxWidth: '100%' },
    pickButton: {
      minHeight: 44, paddingHorizontal: 16, borderRadius: 10, backgroundColor: success,
      alignItems: 'center', justifyContent: 'center',
    },
    pickButtonText: { fontSize: 15, fontWeight: '800', color: ppcColors.onAccent },
    rowCountNumber: { fontSize: 34, fontWeight: '800', color: accent, lineHeight: 38 },

    doneRow: {
      flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12, padding: 10, borderRadius: 12,
      backgroundColor: ppcColors.cardBg, borderWidth: 1, borderColor: tint(success, 0.3), minWidth: 0, maxWidth: '100%',
    },
    doneMain: { flexDirection: 'row', alignItems: 'center', gap: 10, flexGrow: 1, flexShrink: 1, flexBasis: 240, minWidth: 0 },
    doneInfo: { flex: 1, minWidth: 0, gap: 4 },
    packedCard: {
      gap: 10, padding: 10, borderRadius: 12, backgroundColor: ppcColors.cardBg, borderWidth: 1,
      borderColor: tint(success, 0.3), minWidth: 0, maxWidth: '100%',
    },
    packedLine: { flexBasis: 'auto', flexGrow: 0 },
    packedFooter: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 },
    packedMeta: { flexGrow: 1 },
    doneName: { fontSize: 15, fontWeight: '700', color: text, flexShrink: 1, minWidth: 0 },
    doneLabel: { fontSize: 13, fontWeight: '700', color: success },

    banner: { padding: 24, borderRadius: 12, gap: 10, alignItems: 'flex-start', minWidth: 0, maxWidth: '100%' },
    bannerNeutral: { backgroundColor: ppcColors.cardBg, borderWidth: 1, borderColor: ppcColors.border },
    bannerTitleNeutral: { fontSize: 22, fontWeight: '800', color: text },
    bannerText: { fontSize: 16, color: text, flexShrink: 1 },

    assistantRow: { flex: 1, flexDirection: 'column' },
    assistantRowWide: { flexDirection: 'row' },
    productWrap: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 28, padding: 24 },
    // Product / lookup / unknown-code screens (ui-ppc#147): a bar with "✕ Fechar" that never scrolls away,
    // then the information in a scroll that grows with the content (never `flex: 1`, which cut it off).
    productScreen: { flex: 1, minHeight: 0 },
    screenBar: {
      flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 10,
      backgroundColor: ppcColors.panelBg, borderBottomWidth: 1, borderBottomColor: ppcColors.border,
    },
    screenBarText: { flex: 1, minWidth: 0, gap: 2 },
    screenBarTitle: { fontSize: 22, fontWeight: '800', color: text },
    closeButton: {
      minHeight: 48, minWidth: 48, paddingHorizontal: 16, borderRadius: 12, borderWidth: 1,
      borderColor: ppcColors.borderSoft, backgroundColor: ppcColors.cardBg, alignItems: 'center', justifyContent: 'center',
    },
    closeButtonText: { fontSize: 16, fontWeight: '700', color: text },
    productBody: { flexGrow: 1, gap: 16, padding: 20 },
    stockCard: { gap: 8 },
    statValueSmall: { fontSize: 28, fontWeight: '800', color: text },
    productPhoto: {
      flexGrow: 1, flexBasis: 360, maxWidth: 560, minHeight: 320, borderRadius: 16, overflow: 'hidden',
      backgroundColor: tint(accent, 0.1), alignItems: 'center', justifyContent: 'center',
    },
    productPhotoImage: { width: '100%', height: '100%' },
    // Product lookup on a phone: small photo, info above the fold.
    productWrapCompact: { gap: 14, padding: 14 },
    consultPhotoCompact: { flexGrow: 0, flexBasis: 'auto', width: '100%', maxWidth: '100%', minHeight: 0, height: 160 },
    consultInitialCompact: { fontSize: 72 },
    productInitial: { fontSize: 160, fontWeight: '800', color: accent },
    productInfo: { flexGrow: 1, flexBasis: 420, minWidth: 0, gap: 16 },
    alreadyBanner: { padding: 16, borderRadius: 12, backgroundColor: tint(danger, 0.12), borderWidth: 2, borderColor: danger },
    alreadyText: { fontSize: 28, fontWeight: '800', color: danger },
    productName: { fontSize: 30, fontWeight: '800', color: text, lineHeight: 36 },
    bigChip: {
      flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 8,
      borderRadius: 999, backgroundColor: ppcColors.cardBg, borderWidth: 2, borderColor: accent,
    },
    bigChipText: { fontSize: 22, fontWeight: '700', color: text },
    bigSwatch: { width: 22, height: 22, borderRadius: 999, borderWidth: 1, borderColor: tint(muted, 0.4) },
    statGrid: { flexDirection: 'row', gap: 12, flexWrap: 'wrap' },
    stat: {
      flexGrow: 1, flexBasis: 140, padding: 14, borderRadius: 12, backgroundColor: ppcColors.cardBg,
      borderWidth: 1, borderColor: ppcColors.border,
    },
    statLeft: { backgroundColor: tint(accent, 0.08), borderColor: tint(accent, 0.3) },
    statLabel: { fontSize: 14, color: muted },
    statValue: { fontSize: 40, fontWeight: '800', color: text },
    // Money does not wrap on a phone card ("R$ 15,0" / "0", ui-ppc#147 Design/UX).
    statValueMoney: { fontSize: 28 },
    statValueSuccess: { color: success },
    statValueAccent: { color: accent },
    fieldLabel: { fontSize: 16, fontWeight: '700', color: text },
    quantityRow: { flexDirection: 'row', gap: 12, flexWrap: 'wrap', alignItems: 'center' },
    quantityInput: {
      width: 200, height: 64, borderRadius: 12, borderWidth: 2, borderColor: accent, paddingHorizontal: 16,
      fontSize: 34, fontWeight: '800', color: text, backgroundColor: ppcColors.cardBg,
    },
    primaryButton: {
      minHeight: 64, paddingHorizontal: 28, borderRadius: 12, backgroundColor: accent,
      alignItems: 'center', justifyContent: 'center',
    },
    primaryButtonText: { fontSize: 20, fontWeight: '700', color: ppcColors.onAccent },
    secondaryButton: {
      minHeight: 48, paddingHorizontal: 20, borderRadius: 12, borderWidth: 1, borderColor: ppcColors.borderSoft,
      backgroundColor: ppcColors.cardBg, alignItems: 'center', justifyContent: 'center',
    },
    secondaryButtonText: { fontSize: 16, fontWeight: '600', color: text },
    linkButton: { minHeight: 48, paddingHorizontal: 4, justifyContent: 'center' },
    linkButtonText: { fontSize: 15, fontWeight: '600', color: accent },
    disabled: { opacity: 0.5 },
    footerActions: { flexDirection: 'row', gap: 16, alignItems: 'center', flexWrap: 'wrap', marginTop: 'auto' },

    centerWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
    alertCard: {
      width: '100%', maxWidth: 780, padding: 28, borderRadius: 16, backgroundColor: ppcColors.cardBg,
      borderWidth: 3, borderColor: warning, gap: 12,
    },
    alertTitle: { fontSize: 30, fontWeight: '800', color: warning },
    alertText: { fontSize: 18, color: text },
    alertHint: { fontSize: 15, color: muted },
    searchInput: {
      height: 52, borderRadius: 10, borderWidth: 1, borderColor: ppcColors.borderSoft, paddingHorizontal: 14,
      fontSize: 18, color: text, backgroundColor: ppcColors.cardBg,
    },
    resultRow: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: 12,
      borderRadius: 10, borderWidth: 1, borderColor: ppcColors.border,
    },

    chooseWrap: { flex: 1, padding: 24, gap: 16 },
    chooseGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
    chooseCard: {
      width: 280, padding: 20, borderRadius: 16, backgroundColor: ppcColors.cardBg, borderWidth: 2,
      borderColor: ppcColors.border, gap: 10,
    },
    chooseSwatch: { width: 56, height: 56, borderRadius: 999, borderWidth: 1, borderColor: tint(muted, 0.4) },
    chooseValue: { fontSize: 22, fontWeight: '800', color: text },

    toast: {
      position: 'absolute', top: 84, alignSelf: 'center', paddingHorizontal: 22, paddingVertical: 12,
      borderRadius: 12, backgroundColor: success,
    },
    toastDanger: { backgroundColor: danger },
    toastText: { fontSize: 18, fontWeight: '700', color: ppcColors.onAccent },
    loadingText: { fontSize: 16, color: muted, padding: 24 },
    errorText: { fontSize: 14, color: danger, paddingHorizontal: 24, paddingTop: 8 },

    // Product lookup (ui-ppc#115): neutral/info, never the warning colour of an error.
    consultBanner: { padding: 14, borderRadius: 12, backgroundColor: tint(accent, 0.1), borderWidth: 1, borderColor: tint(accent, 0.4) },
    consultBannerText: { fontSize: 18, fontWeight: '700', color: accent },
    rowCountNumberSmall: { fontSize: 22, fontWeight: '800', color: text },
    packageDetails: { fontSize: 16, fontWeight: '600', color: text },
    // Search modal of the magnifier (ui-ppc#71): fits a 360 px phone.
    modalBackdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16, backgroundColor: ppcColors.overlay || tint(ppcColors.appBg, 0.85) },
    modalDismissArea: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
    detailCard: {
      width: '100%', maxWidth: 900, maxHeight: '94%', borderRadius: 16, overflow: 'hidden',
      backgroundColor: ppcColors.appBg, borderWidth: 1, borderColor: ppcColors.border,
    },
    detailScroll: { flexGrow: 0, flexShrink: 1 },
    detailPhoto: { flexGrow: 0, flexBasis: 'auto', width: '100%', maxWidth: '100%', minHeight: 0, height: 300 },
    detailPhotoCompact: { height: 200 },
    detailStat: { flexBasis: 120 },
    detailMoney: { fontSize: 19 },
    detailValue: { fontSize: 16, fontWeight: '600', color: text, flexShrink: 1, textAlign: 'right' },
    searchCard: {
      width: '100%', maxWidth: 620, maxHeight: '90%', padding: 20, borderRadius: 16, gap: 12,
      backgroundColor: ppcColors.cardBg, borderWidth: 1, borderColor: ppcColors.border,
    },
  })
}

export default createStyles
