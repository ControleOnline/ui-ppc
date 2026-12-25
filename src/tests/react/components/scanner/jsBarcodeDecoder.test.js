const { describe, expect, it } = global

const { createZxingDecoder, decodeFrameSize, ZXING_FORMAT_NAMES } = require('../../../../react/components/scanner/jsBarcodeDecoder')

// Minimal stand-in of @zxing/library: records the hints and answers what the test sets.
const fakeZxing = answer => {
  const calls = { hints: null, resets: 0 }
  class MultiFormatReader {
    setHints(hints) { calls.hints = hints }
    decodeWithState() {
      if (answer instanceof Error) throw answer
      return { getText: () => answer }
    }
    reset() { calls.resets += 1 }
  }
  const BarcodeFormat = Object.fromEntries(ZXING_FORMAT_NAMES.map((name, index) => [name, index]))
  return {
    calls,
    module: {
      BarcodeFormat,
      DecodeHintType: { POSSIBLE_FORMATS: 'formats', TRY_HARDER: 'tryHarder' },
      MultiFormatReader,
      BinaryBitmap: class { constructor(binarizer) { this.binarizer = binarizer } },
      HybridBinarizer: class { constructor(source) { this.source = source } },
      HTMLCanvasElementLuminanceSource: class { constructor(canvas) { this.canvas = canvas } },
    },
  }
}

describe('decodeFrameSize (ui-ppc#74)', () => {
  it('scales a large frame down to the decode width, keeping the ratio', () => {
    expect(decodeFrameSize(1920, 1080)).toEqual({ width: 1280, height: 720 })
  })

  it('keeps a small frame as it is and ignores a frame without size', () => {
    expect(decodeFrameSize(640, 480)).toEqual({ width: 640, height: 480 })
    expect(decodeFrameSize(0, 0)).toBeNull()
  })
})

describe('createZxingDecoder (ui-ppc#74)', () => {
  it('reads EAN and the label formats with TRY_HARDER', () => {
    const fake = fakeZxing('7891234567895')
    const decode = createZxingDecoder(fake.module)
    expect(decode({})).toBe('7891234567895')
    expect(fake.calls.hints.get('tryHarder')).toBe(true)
    expect(fake.calls.hints.get('formats')).toEqual(expect.arrayContaining([0, 1, 2]))
  })

  it('answers null on a frame without a code and resets the reader', () => {
    const fake = fakeZxing(new Error('NotFoundException'))
    const decode = createZxingDecoder(fake.module)
    expect(decode({})).toBeNull()
    expect(fake.calls.resets).toBe(1)
  })
})
