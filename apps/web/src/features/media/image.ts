// Browser image preparation: decode, strip metadata by re-encoding to WebP,
// and build a bounded thumbnail (same limits as FreeMedia v1).
const MAX_IMAGE_BYTES = 20 * 1024 * 1024
const MAX_PIXELS = 40_000_000
const MAX_EDGE = 16384
const MAX_THUMB_BYTES = 32 * 1024
const THUMB_EDGE = 512

export async function makeThumbnail(bmp: ImageBitmap): Promise<{ blob: Blob; width: number; height: number }> {
  const scale = Math.min(1, THUMB_EDGE / Math.max(bmp.width, bmp.height))
  let w = Math.max(1, Math.round(bmp.width * scale))
  let h = Math.max(1, Math.round(bmp.height * scale))
  for (let attempt = 0; attempt < 6; attempt++) {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    c.getContext('2d')!.drawImage(bmp, 0, 0, w, h)
    for (const q of [0.8, 0.6, 0.4]) {
      const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/webp', q))
      if (blob && blob.size <= MAX_THUMB_BYTES) return { blob, width: w, height: h }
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
    const blob = await new Promise<Blob>((ok, fail) =>
      canvas.toBlob((b) => (b ? ok(b) : fail(Error('Image encoding failed'))), 'image/webp', 0.86),
    )
    if (blob.size > MAX_IMAGE_BYTES) throw Error('Image too large after optimization')
    const thumb = await makeThumbnail(bmp)
    const base = (file.name.replace(/\.[^.]+$/, '') || 'image').slice(0, 200)
    return {
      name: base + '.webp',
      mime: 'image/webp',
      bytes: new Uint8Array(await blob.arrayBuffer()),
      width: bmp.width,
      height: bmp.height,
      thumbnail: {
        bytes: new Uint8Array(await thumb.blob.arrayBuffer()),
        mime: 'image/webp',
        width: thumb.width,
        height: thumb.height,
      },
    }
  } finally {
    bmp.close()
  }
}
