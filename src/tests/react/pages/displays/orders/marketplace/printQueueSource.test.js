const { describe, expect, it } = global
const fs = require('fs')
const path = require('path')

const dir = path.join(__dirname, '../../../../../../react/pages/displays/orders/marketplace')
const read = name => fs.readFileSync(path.join(dir, name), 'utf8')

describe('print queue of the labels modal (app-community#2349)', () => {
  it('lists the queue of the same printer the labels are sent to', () => {
    expect(read('useMarketplaceShipments.js')).toMatch(
      /queuePrinterDevice: String\(\s*pickServerPrinter\(\{ printerOptions, selectedValue: printOptions\.destination, configuredValue: configuredPrinterValue/,
    )
  })

  it('refreshes the queue while the modal is open', () => {
    const list = read('PrintQueueList.js')
    expect(list).toContain('export const QUEUE_REFRESH_MS = 5000')
    expect(list).toContain('setInterval(load, QUEUE_REFRESH_MS)')
    expect(list).toContain('clearInterval(timer)')
  })
})
