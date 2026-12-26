// JavaScript barcode decoding for browsers without BarcodeDetector (Safari/iPhone, Firefox), ui-ppc#74.
// The iPhone opened the camera but never read a code: Safari has no BarcodeDetector and the fallback was
// expo-camera's web reader, which only reads QR. ZXing (pure JS, no network, no WASM) reads the product
// EAN and the Mercado Livre labels (QR of Flex, Code 128 of Agência) from the video frames.

// Formats read by the camera, in ZXing's BarcodeFormat names.
export const ZXING_FORMAT_NAMES = ['QR_CODE', 'CODE_128', 'EAN_13', 'EAN_8', 'UPC_A', 'UPC_E', 'CODE_39', 'ITF', 'DATA_MATRIX', 'PDF_417']

// Frames are scaled down before decoding: enough for an EAN at arm's length, light on an old iPhone.
export const MAX_DECODE_WIDTH = 1280

/** Canvas size for a video frame, keeping the aspect ratio and never above MAX_DECODE_WIDTH. */
export const decodeFrameSize = (videoWidth, videoHeight, maxWidth = MAX_DECODE_WIDTH) => {
  const width = Number(videoWidth) || 0
  const height = Number(videoHeight) || 0
  if (width <= 0 || height <= 0) return null
  const scale = Math.min(1, maxWidth / width)
  return { width: Math.round(width * scale), height: Math.round(height * scale) }
}

/**
 * Decoder over a ZXing module (`@zxing/library`): `decode(canvas)` → text or null. The module is passed in
 * so the rule is testable without a browser.
 */
export const createZxingDecoder = zxing => {
  const { BarcodeFormat, DecodeHintType, MultiFormatReader, BinaryBitmap, HybridBinarizer, HTMLCanvasElementLuminanceSource } = zxing
  const hints = new Map()
  hints.set(DecodeHintType.POSSIBLE_FORMATS, ZXING_FORMAT_NAMES.map(name => BarcodeFormat[name]).filter(value => value !== undefined))
  hints.set(DecodeHintType.TRY_HARDER, true)
  const reader = new MultiFormatReader()
  reader.setHints(hints)

  return canvas => {
    try {
      const bitmap = new BinaryBitmap(new HybridBinarizer(new HTMLCanvasElementLuminanceSource(canvas)))
      const text = String(reader.decodeWithState(bitmap)?.getText?.() || '').trim()
      return text || null
    } catch {
      // NotFoundException on every frame without a code: the next frame is tried.
      return null
    } finally {
      reader.reset?.()
    }
  }
}

/** Loads ZXing only when the camera needs it (evaluated on first use, not when the screen opens). */
export const loadZxingDecoder = async () => {
  try {
    // A plain require: Metro bundles it for the web build; dynamic import() is not reliable there.
    const zxing = require('@zxing/library')
    return createZxingDecoder(zxing?.default && !zxing.MultiFormatReader ? zxing.default : zxing)
  } catch {
    return null
  }
}
