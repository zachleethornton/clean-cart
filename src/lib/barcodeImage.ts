/**
 * Read a grocery barcode (UPC / EAN) from a photo. Used by "Take a picture" on the Scan screen,
 * which works on every iPhone even when live camera scanning doesn't.
 *
 * Phone photos are large (12+ megapixels) and often rotated, so we try a few sizes, both
 * orientations, and a center crop before giving up. The zxing library is loaded on demand.
 */

type Source = HTMLImageElement | ImageBitmap

async function loadImage(file: Blob): Promise<Source> {
  // createImageBitmap respects the photo's EXIF rotation in current Safari and Chrome.
  if (typeof createImageBitmap === 'function') {
    try {
      return await createImageBitmap(file, { imageOrientation: 'from-image' })
    } catch {
      /* fall back to <img> below */
    }
  }
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    return img
  } finally {
    // the decoded image stays usable after the URL is revoked
    setTimeout(() => URL.revokeObjectURL(url), 0)
  }
}

function sizeOf(src: Source) {
  return 'naturalWidth' in src ? { w: src.naturalWidth, h: src.naturalHeight } : { w: src.width, h: src.height }
}

/** Draw the image scaled so its longer side is `max` px, optionally rotated 90°, optionally cropped to the middle. */
function draw(src: Source, max: number, rotate: boolean, crop: number): HTMLCanvasElement {
  const { w, h } = sizeOf(src)
  const scale = Math.min(1, max / Math.max(w, h))
  // crop: fraction of the image (centered) to keep, e.g. 0.6 keeps the middle 60%
  const sw = w * crop
  const sh = h * crop
  const sx = (w - sw) / 2
  const sy = (h - sh) / 2
  const dw = Math.round(sw * scale)
  const dh = Math.round(sh * scale)
  const canvas = document.createElement('canvas')
  canvas.width = rotate ? dh : dw
  canvas.height = rotate ? dw : dh
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  if (rotate) {
    ctx.translate(canvas.width / 2, canvas.height / 2)
    ctx.rotate(Math.PI / 2)
    ctx.drawImage(src, sx, sy, sw, sh, -dw / 2, -dh / 2, dw, dh)
  } else {
    ctx.drawImage(src, sx, sy, sw, sh, 0, 0, dw, dh)
  }
  return canvas
}

/** Returns the barcode digits, or null if none could be read. */
export async function decodeBarcodeFromFile(file: Blob): Promise<string | null> {
  const [{ BrowserMultiFormatReader }, { BarcodeFormat, DecodeHintType }] = await Promise.all([
    import('@zxing/browser'),
    import('@zxing/library'),
  ])
  const hints = new Map()
  hints.set(DecodeHintType.POSSIBLE_FORMATS, [
    BarcodeFormat.EAN_13,
    BarcodeFormat.UPC_A,
    BarcodeFormat.EAN_8,
    BarcodeFormat.UPC_E,
  ])
  hints.set(DecodeHintType.TRY_HARDER, true)
  const reader = new BrowserMultiFormatReader(hints)
  const img = await loadImage(file)

  const attempts: [number, boolean, number][] = [
    [1200, false, 1],
    [1200, true, 1],
    [1600, false, 0.6],
    [1600, true, 0.6],
    [800, false, 1],
    [800, true, 1],
    [2400, false, 0.4],
    [2400, true, 0.4],
  ]
  for (const [max, rotate, crop] of attempts) {
    try {
      const text = reader.decodeFromCanvas(draw(img, max, rotate, crop)).getText()
      if (/^\d{8,14}$/.test(text)) return text
    } catch {
      // NotFoundException etc. – try the next variant
    }
  }
  if ('close' in img) img.close()
  return null
}
