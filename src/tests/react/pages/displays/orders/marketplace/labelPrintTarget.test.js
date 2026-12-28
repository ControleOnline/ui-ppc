const {
  LABEL_PRINT_MODE_BROWSER,
  LABEL_PRINT_MODE_SERVER,
  createLabelRequestQueue,
  findPrinterOption,
  labelRequestKey,
  pickServerPrinter,
  resolveServerPrinter,
  resolveLabelPrintCapability,
  summarizeLabelPrint,
  withLabelTimeout,
} = require('../../../../../../react/pages/displays/orders/marketplace/labelPrintTarget')
const { buildLabelsBody } = require('../../../../../../react/pages/displays/orders/marketplace/labelOrderIds')
const { jest } = require('@jest/globals')
const { describe, expect, it } = global

describe('where labels print (ui-ppc#91)', () => {
  it('web keeps the browser PDF path, only when the browser can print', () => {
    expect(resolveLabelPrintCapability({ platform: 'web', webPrint: true })).toEqual({ mode: LABEL_PRINT_MODE_BROWSER, canPrint: true })
    expect(resolveLabelPrintCapability({ platform: 'web', webPrint: false, configuredPrinter: 'x' }).canPrint).toBe(false)
  })

  it('the Android app can print as soon as a printer is fixed on the device', () => {
    expect(resolveLabelPrintCapability({ platform: 'android', configuredPrinter: '66:32:0F:E0:D3:49' }))
      .toEqual({ mode: LABEL_PRINT_MODE_SERVER, canPrint: true })
    expect(resolveLabelPrintCapability({ platform: 'ios', configuredPrinter: '/device_configs/7' }).canPrint).toBe(true)
  })

  it('the app shows no print button without a fixed printer, even if the browser check passes', () => {
    expect(resolveLabelPrintCapability({ platform: 'android', webPrint: true, configuredPrinter: '' }))
      .toEqual({ mode: null, canPrint: false })
    expect(resolveLabelPrintCapability({ platform: 'android', configuredPrinter: '   ' }).canPrint).toBe(false)
  })

  it('finds the printer device: the chosen one first, then the fixed one', () => {
    const options = [{ device: 'AA', configIri: '/device_configs/1' }, { device: '66:32:0F:E0:D3:49', configIri: '/device_configs/2' }]
    const getValue = option => option.configIri
    expect(pickServerPrinter({ printerOptions: options, selectedValue: '/device_configs/1', configuredValue: '/device_configs/2', getValue }).device).toBe('AA')
    expect(pickServerPrinter({ printerOptions: options, selectedValue: 'browser', configuredValue: '/device_configs/2', getValue }).device).toBe('66:32:0F:E0:D3:49')
    expect(pickServerPrinter({ printerOptions: options, configuredValue: 'none', getValue })).toBe(null)
    expect(pickServerPrinter({ printerOptions: [], configuredValue: 'x' })).toBe(null)
  })

  it('finds the fixed printer by its device id when the options use the config IRI (ui-ppc#144)', () => {
    const options = [{ device: 'AA', configIri: '/device_configs/1' }, { device: '66:32:0F:E0:D3:49', configIri: '/device_configs/486' }]
    const getValue = option => option.configIri
    // Production: device config `printer` = Bluetooth address, option value = /device_configs/486.
    expect(pickServerPrinter({ printerOptions: options, selectedValue: '', configuredValue: '66:32:0F:E0:D3:49', getValue }).configIri).toBe('/device_configs/486')
    expect(pickServerPrinter({ printerOptions: options, selectedValue: 'browser', configuredValue: '66:32:0F:E0:D3:49', getValue }).device).toBe('66:32:0F:E0:D3:49')
    expect(findPrinterOption({ printerOptions: options, value: '66:32:0F:E0:D3:49', getValue }).configIri).toBe('/device_configs/486')
    expect(findPrinterOption({ printerOptions: options, value: '/device_configs/1', getValue }).device).toBe('AA')
    expect(findPrinterOption({ printerOptions: options, value: '  ', getValue })).toBe(null)
    expect(findPrinterOption({ printerOptions: null, value: 'AA' })).toBe(null)
  })

  it('asks the API for a device print only when a printer is given', () => {
    expect(buildLabelsBody(1, { selection: 'unprinted' })).toEqual({ provider_id: 1, only_unprinted: true, format: 'pdf' })
    expect(buildLabelsBody(1, { selection: 'unprinted', orderIds: [5, 6], printer: { device: '66:32:0F:E0:D3:49' } })).toEqual({
      provider_id: 1, only_unprinted: false, order_ids: [5, 6], format: 'pdf', target: 'device', device: '66:32:0F:E0:D3:49',
    })
  })

  it('reads the API answer', () => {
    expect(summarizeLabelPrint({ pages: 3, printed: [1, 2], failed: [] })).toEqual({ printed: 2, failed: 0, pages: 3, ok: true, empty: false })
    expect(summarizeLabelPrint({ pages: 0, printed: [], failed: [{ order_id: 1 }] })).toMatchObject({ ok: false, empty: false })
    expect(summarizeLabelPrint({ documents: [{}, {}], printed: [1] }).pages).toBe(2)
    expect(summarizeLabelPrint(null)).toEqual({ printed: 0, failed: 0, pages: 0, ok: false, empty: true })
  })
})

describe('labels request with a time limit (ui-ppc#162)', () => {
  it('rejects with label_timeout when the API does not answer', async () => {
    await expect(withLabelTimeout(new Promise(() => {}), 10)).rejects.toThrow('label_timeout')
  })

  it('passes the answer through when the API answers in time', async () => {
    await expect(withLabelTimeout(Promise.resolve({ pages: 1 }), 1000)).resolves.toEqual({ pages: 1 })
  })
})

describe('Etiqueta button on the tablet (ui-ppc#166)', () => {
  const BT = '66:32:0F:E0:D3:49'
  const getValue = option => option.configIri

  it('prints to the fixed device while the printer options are still loading', () => {
    expect(resolveServerPrinter({ printerOptions: [], configuredValue: BT, getValue })).toEqual({ device: BT })
    expect(resolveServerPrinter({ printerOptions: undefined, configuredValue: ` ${BT} `, getValue })).toEqual({ device: BT })
  })

  it('keeps the loaded option when it exists, and no guess once options loaded without it', () => {
    const options = [{ device: BT, configIri: '/device_configs/486', alias: 'Bluetooth' }]
    expect(resolveServerPrinter({ printerOptions: options, configuredValue: BT, getValue }).alias).toBe('Bluetooth')
    expect(resolveServerPrinter({ printerOptions: options, configuredValue: 'AA:BB', getValue })).toBe(null)
  })

  it('a config IRI or nothing fixed is not a device id', () => {
    expect(resolveServerPrinter({ printerOptions: [], configuredValue: '/device_configs/486', getValue })).toBe(null)
    expect(resolveServerPrinter({ printerOptions: [], configuredValue: '', getValue })).toBe(null)
  })

  it('same labels share a key whatever the order', () => {
    expect(labelRequestKey([74650, 74649])).toBe(labelRequestKey([74649, 74650]))
    expect(labelRequestKey(null)).toBe('all')
    expect(labelRequestKey([])).toBe('all')
  })

  it('runs label requests one at a time and drops a repeat of labels already on their way', async () => {
    const queue = createLabelRequestQueue()
    const events = []
    let releaseFirst
    const first = queue.run('1', () => new Promise(resolve => {
      events.push('start 1')
      releaseFirst = () => { events.push('end 1'); resolve('one') }
    }))
    expect(queue.run('1', () => Promise.resolve('again'))).toBe(null)
    const second = queue.run('2', () => { events.push('start 2'); return Promise.resolve('two') })
    await Promise.resolve()
    expect(events).toEqual(['start 1'])
    releaseFirst()
    await expect(first).resolves.toBe('one')
    await expect(second).resolves.toBe('two')
    expect(events).toEqual(['start 1', 'end 1', 'start 2'])
    // Finished: the same labels can be printed again.
    await expect(queue.run('1', () => Promise.resolve('reprint'))).resolves.toBe('reprint')
  })

  it('keeps the labels taken for a moment after the answer, so a second tap of one gesture is dropped (ui-ppc#22)', async () => {
    jest.useFakeTimers()
    const queue = createLabelRequestQueue({ repeatGuardMs: 4000 })
    await expect(queue.run('all', () => Promise.resolve('ok'))).resolves.toBe('ok')
    expect(queue.run('all', () => Promise.resolve('again'))).toBe(null)
    jest.advanceTimersByTime(4001)
    await expect(queue.run('all', () => Promise.resolve('later'))).resolves.toBe('later')
    jest.useRealTimers()
  })

  it('a failed request does not block the next one', async () => {
    const queue = createLabelRequestQueue()
    await expect(queue.run('1', () => Promise.reject(new Error('lock')))).rejects.toThrow('lock')
    await expect(queue.run('1', () => Promise.resolve('ok'))).resolves.toBe('ok')
  })
})
