import React, { useEffect, useRef } from 'react'

import { browserHasBarcodeDetector, pickSupportedFormats } from './cameraSupport'
import { decodeFrameSize, loadZxingDecoder } from './jsBarcodeDecoder'

const DETECT_INTERVAL_MS = 200

const stopStream = stream => {
  stream?.getTracks?.().forEach(track => track.stop())
}

// One frame → code, with the browser's BarcodeDetector or, where it does not exist (Safari/iPhone), ZXing
// on a canvas copy of the frame (ui-ppc#74).
const createFrameReader = async () => {
  if (browserHasBarcodeDetector()) {
    let supported = null
    try {
      supported = await globalThis.BarcodeDetector.getSupportedFormats?.()
    } catch {
      supported = null
    }
    const detector = new globalThis.BarcodeDetector({ formats: pickSupportedFormats(supported) })
    return async video => String((await detector.detect(video))?.[0]?.rawValue || '').trim()
  }
  const decode = await loadZxingDecoder()
  if (!decode) return null
  const canvas = globalThis.document?.createElement?.('canvas')
  const context = canvas?.getContext?.('2d', { willReadFrequently: true })
  if (!context) return null
  return async video => {
    const size = decodeFrameSize(video.videoWidth, video.videoHeight)
    if (!size) return ''
    canvas.width = size.width
    canvas.height = size.height
    context.drawImage(video, 0, 0, size.width, size.height)
    return decode(canvas) || ''
  }
}

/**
 * Web camera (app-community#2057): reads QR, Code 128 (Mercado Livre agency label) and EAN of the product
 * with BarcodeDetector, or ZXing in JavaScript where the browser has none (iPhone, ui-ppc#74).
 * `onCode` gets the first code read; `onError` gets the getUserMedia error; `onReady` fires once the
 * stream plays and the frame reader (BarcodeDetector or ZXing) is loaded, so the modal keeps its
 * "preparing camera" state until then (ui-ppc#74).
 */
const WebBarcodeCamera = ({ active, onCode, onError, onReady, facing = 'back' }) => {
  const videoRef = useRef(null)
  const onCodeRef = useRef(onCode)
  const onErrorRef = useRef(onError)
  const onReadyRef = useRef(onReady)

  useEffect(() => {
    onCodeRef.current = onCode
    onErrorRef.current = onError
    onReadyRef.current = onReady
  }, [onCode, onError, onReady])

  useEffect(() => {
    if (!active) return undefined
    let stream = null
    let timer = null
    let stopped = false

    const start = async () => {
      try {
        stream = await globalThis.navigator.mediaDevices.getUserMedia({
          audio: false,
          // 1280×720 is enough for an EAN and keeps the iPhone from sending a 4K stream.
          video: { facingMode: { ideal: facing === 'front' ? 'user' : 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
        })
        if (stopped) {
          stopStream(stream)
          return
        }
        const video = videoRef.current
        if (!video) return
        // iOS only plays an inline camera stream when the element is muted and playsinline before play().
        video.setAttribute?.('playsinline', 'true')
        video.setAttribute?.('muted', 'true')
        video.muted = true
        video.srcObject = stream
        await video.play?.()?.catch?.(() => {})

        const readFrame = await createFrameReader()
        if (!readFrame) throw new Error('barcode_reader_unavailable')
        if (stopped) return
        onReadyRef.current?.()

        const tick = async () => {
          if (stopped) return
          try {
            if (video.readyState >= 2) {
              const value = await readFrame(video)
              if (value && !stopped) {
                onCodeRef.current?.(value)
                return
              }
            }
          } catch {
            // A frame that cannot be read is skipped; the next one is tried.
          }
          timer = setTimeout(tick, DETECT_INTERVAL_MS)
        }
        void tick()
      } catch (error) {
        if (!stopped) onErrorRef.current?.(error)
      }
    }

    void start()
    return () => {
      stopped = true
      if (timer) clearTimeout(timer)
      stopStream(stream)
    }
  }, [active, facing])

  // react-native-web renders through react-dom, so a plain <video> works inside the View tree.
  return React.createElement('video', {
    ref: videoRef,
    autoPlay: true,
    muted: true,
    playsInline: true,
    style: { width: '100%', height: '100%', objectFit: 'cover', display: 'block' },
  })
}

export default WebBarcodeCamera
