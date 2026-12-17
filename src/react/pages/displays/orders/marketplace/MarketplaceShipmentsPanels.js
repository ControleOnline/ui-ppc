import React from 'react'

import MarketplaceLabelPrintPanel from './MarketplaceLabelPrintPanel'
import MarketplacePackPanel, { MarketplaceScanAlert } from './MarketplacePackPanel'
import { useMarketplaceStyles } from './marketplaceShipments.styles'

/** Print panel, scan warning and packing panel shown above the conference order list. */
const MarketplaceShipmentsPanels = ({ shipments }) => {
  const { styles, ppcColors } = useMarketplaceStyles()

  return (
    <>
      <MarketplaceLabelPrintPanel shipments={shipments} styles={styles} ppcColors={ppcColors} />
      <MarketplaceScanAlert shipments={shipments} styles={styles} />
      <MarketplacePackPanel shipments={shipments} styles={styles} />
    </>
  )
}

/** Only the print panel (opened by its button): the product conference draws scans by itself. */
export const MarketplacePrintPanel = ({ shipments }) => {
  const { styles, ppcColors } = useMarketplaceStyles()
  return <MarketplaceLabelPrintPanel shipments={shipments} styles={styles} ppcColors={ppcColors} />
}

export default MarketplaceShipmentsPanels
