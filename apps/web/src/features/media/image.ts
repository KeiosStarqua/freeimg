// Browser image preparation: decode, strip metadata by re-encoding to WebP,
// and build a bounded thumbnail (same limits as FreeMedia v1).
const MAX_IMAGE_BYTES = 20 * 1024 * 1024
const MAX_PIXELS = 40_000_000
const MAX_EDGE = 16384
const MAX_THUMB_BYTES = 32 * 1024
const THUMB_EDGE = 512

const EXT = { 'image/webp': '.webp', 'image/jpeg': '.jpg', 'image/png': '.png' } as const
type ImageMime = keyof typeof EXT

function normalizeMime(type: string): ImageMime | null {
  return type === 'image/webp' || type === 'image/jpeg' || type === 'image/png' ? type : null
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((ok, fail) => {
    canvas.toBlob((b) => (b ? ok(b) : fail(Error('Image encoding failed'))), type, quality)
  })
}

function isWebp(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  )
}

function hasTransparency(bmp: ImageBitmap): boolean {
  const scale = Math.min(1, 64 / Math.max(bmp.width, bmp.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bmp.width * scale))
  canvas.height = Math.max(1, Math.round(bmp.height * scale))
  const ctx = canvas.getContext('2d')
  if (!ctx) return false
  ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height)
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data
  for (let i = 3; i < data.length; i += 4) if (data[i] < 255) return true
  return false
}

export async function makeThumbnail(
  bmp: ImageBitmap,
  type = 'image/webp',
): Promise<{ blob: Blob; width: number; height: number; mime: ImageMime }> {
  const scale = Math.min(1, THUMB_EDGE / Math.max(bmp.width, bmp.height))
  let w = Math.max(1, Math.round(bmp.width * scale))
  let h = Math.max(1, Math.round(bmp.height * scale))
  for (let attempt = 0; attempt < 6; attempt++) {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    c.getContext('2d')!.drawImage(bmp, 0, 0, w, h)
    for (const q of [0.8, 0.6, 0.4]) {
      const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, type, q))
      if (blob && blob.size <= MAX_THUMB_BYTES) {
        return { blob, width: w, height: h, mime: normalizeMime(blob.type) || (normalizeMime(type) ?? 'image/webp') }
      }
    }
    w = Math.max(1, Math.floor(w * 0.7))
    h = Math.max(1, Math.floor(h * 0.7))
  }
  throw Error('Could not build a thumbnail for this image')
}

export async function prepareBrowserImage(file: File) {
  const mimeIn = String(file.type || '').toLowerCase()
  if (!/^image\/(png|jpeg|webp|gif)$/.test(mimeIn)) throw Error('Unsupported image type (PNG, JPEG, WebP or GIF)')
  let bmp: ImageBitmap
  try {
    bmp = await createImageBitmap(file)
  } catch {
    throw Error('Could not decode this image')
  }
  try {
    if (bmp.width > MAX_EDGE || bmp.height > MAX_EDGE || bmp.width * bmp.height > MAX_PIXELS)
      throw Error('Image dimensions exceed limits')
    const canvas = document.createElement('canvas')
    canvas.width = bmp.width
    canvas.height = bmp.height
    canvas.getContext('2d')!.drawImage(bmp, 0, 0)
    let blob = await canvasToBlob(canvas, 'image/webp', 0.86)
    let bytes = new Uint8Array(await blob.arrayBuffer())
    let mime = normalizeMime(blob.type)
    if (mime !== 'image/webp' || !isWebp(bytes)) {
      // Safari/iOS silently returns PNG for a requested image/webp. Re-encode
      // to a supported format instead of storing multi-MiB PNG as WebP.
      const target: ImageMime = hasTransparency(bmp) ? 'image/png' : 'image/jpeg'
      if (!(target === 'image/png' && mime === 'image/png')) {
        blob = await canvasToBlob(canvas, target, 0.86)
        bytes = new Uint8Array(await blob.arrayBuffer())
      }
      mime = normalizeMime(blob.type) || target
    }
    if (!mime) throw Error('Image encoding failed')
    if (bytes.length > MAX_IMAGE_BYTES) throw Error('Image too large after optimization')
    const thumb = await makeThumbnail(bmp, mime)
    const base = (file.name.replace(/\.[^.]+$/, '') || 'image').slice(0, 200)
    return {
      name: base + EXT[mime],
      mime,
      bytes,
      width: bmp.width,
      height: bmp.height,
      thumbnail: {
        bytes: new Uint8Array(await thumb.blob.arrayBuffer()),
        mime: thumb.mime,
        width: thumb.width,
        height: thumb.height,
      },
    }
  } finally {
    bmp.close()
  }
}
