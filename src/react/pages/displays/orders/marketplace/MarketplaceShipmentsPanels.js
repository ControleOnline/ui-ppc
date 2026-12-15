import React from 'react'

import MarketplaceLabelPrintPanel from './MarketplaceLabelPrintPanel'
import MarketplacePackPanel, { MarketplaceUnknownCodeAlert } from './MarketplacePackPanel'
import { useMarketplaceStyles } from './marketplaceShipments.styles'

/** Print panel, scan warning and packing panel shown above the conference order list. */
const MarketplaceShipmentsPanels = ({ shipments }) => {
  const { styles, brandColors } = useMarketplaceStyles()

  return (
    <>
      <MarketplaceLabelPrintPanel shipments={shipments} styles={styles} brandColors={brandColors} />
      <MarketplaceUnknownCodeAlert shipments={shipments} styles={styles} />
      <MarketplacePackPanel shipments={shipments} styles={styles} />
    </>
  )
}

export default MarketplaceShipmentsPanels
