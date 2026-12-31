// Full screen modals draw edge-to-edge on Android: their padding must add the system bar insets,
// otherwise the bottom button stays behind the navigation bar (ui-ppc#80).
export const modalInsetPadding = (insets, base = 16) => ({
  paddingTop: base + (insets?.top || 0),
  paddingBottom: base + (insets?.bottom || 0),
  paddingLeft: base + (insets?.left || 0),
  paddingRight: base + (insets?.right || 0),
})
