import { useEffect, useRef, useState } from 'react'
import { Button } from './ui'

/**
 * Camera barcode scanner. The zxing library (~400 KB) is loaded only when the camera is opened,
 * so it doesn't slow down the rest of the app. Works in iOS Safari and home-screen PWAs.
 */
export function CameraScanner({ onCode, onClose }: { onCode: (code: string) => void; onClose: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let stop: (() => void) | undefined
    let cancelled = false
    ;(async () => {
      try {
        const [{ BrowserMultiFormatReader }, { BarcodeFormat, DecodeHintType }] = await Promise.all([
          import('@zxing/browser'),
          import('@zxing/library'),
        ])
        const hints = new Map()
        hints.set(DecodeHintType.POSSIBLE_FORMATS, [
          BarcodeFormat.UPC_A,
          BarcodeFormat.UPC_E,
          BarcodeFormat.EAN_13,
          BarcodeFormat.EAN_8,
        ])
        const reader = new BrowserMultiFormatReader(hints)
        if (cancelled || !videoRef.current) return
        const controls = await reader.decodeFromConstraints(
          { video: { facingMode: { ideal: 'environment' } }, audio: false },
          videoRef.current,
          (result) => {
            if (result) {
              controls.stop()
              navigator.vibrate?.(50)
              onCode(result.getText())
            }
          },
        )
        stop = () => controls.stop()
        if (cancelled) stop()
      } catch (e) {
        const name = e instanceof Error ? e.name : ''
        setError(
          name === 'NotAllowedError'
            ? 'Camera access was blocked. Allow camera access for this site in Settings → Safari → Camera, or type the number instead.'
            : 'Couldn’t start the camera on this device. You can type the barcode number instead.',
        )
      }
    })()
    return () => {
      cancelled = true
      stop?.()
    }
  }, [onCode])

  return (
    <div className="space-y-3">
      {error ? (
        <p role="alert" className="rounded-lg bg-info-bg px-3 py-2 text-info-ink">
          {error}
        </p>
      ) : (
        <div className="relative overflow-hidden rounded-2xl bg-black">
          <video ref={videoRef} className="aspect-[4/3] w-full object-cover" playsInline muted aria-label="Camera preview" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-8 top-1/2 h-24 -translate-y-1/2 rounded-xl border-4 border-white/80" />
          <p className="absolute inset-x-0 bottom-2 text-center text-sm text-white">Point at the barcode</p>
        </div>
      )}
      <Button className="w-full" onClick={onClose}>
        Close camera
      </Button>
    </div>
  )
}
