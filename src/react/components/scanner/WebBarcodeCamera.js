import React, { useEffect, useRef } from 'react'

import { pickSupportedFormats } from './cameraSupport'

const DETECT_INTERVAL_MS = 200

const stopStream = stream => {
  stream?.getTracks?.().forEach(track => track.stop())
}

/**
 * Web camera with the browser's BarcodeDetector (app-community#2057): reads QR, Code 128 (Mercado
 * Livre agency label) and EAN of the product. Only rendered where `window.BarcodeDetector` exists.
 * `onCode` gets the first code read; `onError` gets the getUserMedia error.
 */
const WebBarcodeCamera = ({ active, onCode, onError, facing = 'back' }) => {
  const videoRef = useRef(null)
  const onCodeRef = useRef(onCode)
  const onErrorRef = useRef(onError)

  useEffect(() => {
    onCodeRef.current = onCode
    onErrorRef.current = onError
  }, [onCode, onError])

  useEffect(() => {
    if (!active) return undefined
    let stream = null
    let timer = null
    let stopped = false

    const start = async () => {
      try {
        stream = await globalThis.navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: facing === 'front' ? 'user' : 'environment' } },
        })
        if (stopped) {
          stopStream(stream)
          return
        }
        const video = videoRef.current
        if (!video) return
        video.srcObject = stream
        await video.play?.()?.catch?.(() => {})

        let supported = null
        try {
          supported = await globalThis.BarcodeDetector.getSupportedFormats?.()
        } catch {
          supported = null
        }
        const detector = new globalThis.BarcodeDetector({ formats: pickSupportedFormats(supported) })

        const tick = async () => {
          if (stopped) return
          try {
            if (video.readyState >= 2) {
              const found = await detector.detect(video)
              const value = String(found?.[0]?.rawValue || '').trim()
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
