// Minimal image dimension readers for Node (PNG, GIF, JPEG, WebP).
const MAX_EDGE = 16384
const MAX_PIXELS = 40_000_000

function valid(width: number, height: number): { width: number; height: number } {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1)
    throw new Error('Could not determine image dimensions')
  if (width > MAX_EDGE || height > MAX_EDGE || width * height > MAX_PIXELS)
    throw new Error('Image dimensions exceed limits')
  return { width, height }
}

function pngDims(b: Uint8Array) {
  if (b.length < 24 || b[0] !== 0x89 || b[1] !== 0x50 || b[2] !== 0x4e || b[3] !== 0x47)
    throw new Error('Invalid PNG')
  const view = new DataView(b.buffer, b.byteOffset, b.byteLength)
  return valid(view.getUint32(16), view.getUint32(20))
}

function gifDims(b: Uint8Array) {
  if (b.length < 10 || b[0] !== 0x47 || b[1] !== 0x49 || b[2] !== 0x46)
    throw new Error('Invalid GIF')
  const view = new DataView(b.buffer, b.byteOffset, b.byteLength)
  return valid(view.getUint16(6, true), view.getUint16(8, true))
}

function jpegDims(b: Uint8Array) {
  if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8) throw new Error('Invalid JPEG')
  const view = new DataView(b.buffer, b.byteOffset, b.byteLength)
  let at = 2
  while (at + 3 < b.length) {
    if (b[at] !== 0xff) throw new Error('Invalid JPEG marker')
    while (at < b.length && b[at] === 0xff) at++
    if (at >= b.length) break
    const marker = b[at++]
    if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7)) continue
    if (at + 1 >= b.length) break
    const len = view.getUint16(at)
    if (len < 2 || at + len > b.length) break
    const sof = [0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]
    if (sof.includes(marker)) {
      if (at + 7 > b.length) break
      return valid(view.getUint16(at + 5), view.getUint16(at + 3))
    }
    at += len
  }
  throw new Error('Could not determine JPEG dimensions')
}

function webpDims(b: Uint8Array) {
  if (b.length < 25 || String.fromCharCode(...b.subarray(0, 4)) !== 'RIFF' || String.fromCharCode(...b.subarray(8, 12)) !== 'WEBP')
    throw new Error('Invalid WebP')
  const view = new DataView(b.buffer, b.byteOffset, b.byteLength)
  const fourcc = String.fromCharCode(...b.subarray(12, 16))
  if (fourcc === 'VP8X') {
    if (b.length < 30) throw new Error('Invalid WebP VP8X chunk')
    const w = 1 + (b[24] | (b[25] << 8) | (b[26] << 16))
    const h = 1 + (b[27] | (b[28] << 8) | (b[29] << 16))
    return valid(w, h)
  }
  if (fourcc === 'VP8 ') {
    if (b.length < 30 || b[23] !== 0x9d || b[24] !== 0x01 || b[25] !== 0x2a) throw new Error('Invalid WebP VP8 header')
    return valid(view.getUint16(26, true) & 0x3fff, view.getUint16(28, true) & 0x3fff)
  }
  if (fourcc === 'VP8L') {
    if (b[20] !== 0x2f || b.length < 25) throw new Error('Invalid WebP VP8L header')
    const bits = view.getUint32(21, true)
    return valid((bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1)
  }
  throw new Error('Unsupported WebP chunk')
}

export function imageDimensions(bytes: Uint8Array, mime?: string): { width: number; height: number } {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)
  const type = String(mime || '').toLowerCase()
  try {
    if (type === 'image/png' || (b[0] === 0x89 && b[1] === 0x50)) return pngDims(b)
    if (type === 'image/gif' || (b[0] === 0x47 && b[1] === 0x49)) return gifDims(b)
    if (type === 'image/jpeg' || (b[0] === 0xff && b[1] === 0xd8)) return jpegDims(b)
    if (type === 'image/webp' || String.fromCharCode(...b.subarray(0, 4)) === 'RIFF') return webpDims(b)
  } catch (e) {
    throw new Error(`Could not determine image dimensions: ${(e as Error).message}`)
  }
  throw new Error('Could not determine image dimensions for this image type')
}
