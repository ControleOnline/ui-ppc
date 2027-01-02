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
    expect(list).not.toContain('setInterval')
  })
})

describe('print queue reacts to the print button (app-community#2349)', () => {
  it('shows a job as sent at once and reloads when the API answers', () => {
    const hook = read('useMarketplaceShipments.js')
    expect(hook).toContain("setQueueSent(current => [...current, { id: `sent-${sentAt}`, registerDate: sentAt, sending: true }])")
    expect(hook).toContain('setQueueVersion(version => version + 1)')
    const list = read('PrintQueueList.js')
    expect(list).toContain('}, [printerDevice, version])')
    expect(list).toContain('mergePrintQueueRows(queue, sent, syncedAt)')
    expect(hook).toContain("concat(spool ? [{ id: spool, registerDate: sentAt, status: 'pending', confirmedAt: Date.now() }] : [])")
    expect(hook).toContain('useEffect(() => { setQueueVersion(version => version + 1) }, [printEventKey])')
    expect(read('MarketplaceLabelPrintPanel.js')).toContain('sent={shipments.queueSent} version={shipments.queueVersion}')
  })

  it('names the pending and error states of the spool', () => {
    const list = read('PrintQueueList.js')
    expect(list).toContain("if (job.status === 'pending') return t('label', 'printQueuePending')")
    expect(list).toContain("if (job.status === 'error') return t('label', 'printQueueError')")
  })
})

describe('print modal layout (ui-ppc#170 Design/UX)', () => {
  it('keeps the queue summary at content height inside the column modal card', () => {
    expect(read('PrintQueueList.js')).toContain('style={[styles.printSummary, styles.printModalSummary]}')
  })

  it('does not stretch the status box to the card height', () => {
    const styles = read('marketplaceShipments.styles.js')
    const statusBox = styles.slice(styles.indexOf('statusBox: {'), styles.indexOf('}', styles.indexOf('statusBox: {')))
    expect(statusBox).not.toContain("flexBasis: '100%'")
  })
})
