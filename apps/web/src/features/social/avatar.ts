// Identity avatar/banner processing and upload. Pure helpers stay free of
// browser imports so they can be tested in Node.
import { canonicalJson } from '@freeimg/protocol'
import { socialMediaContext, uploadPublicImage } from '@freeimg/core'

export const IDENTITY_REFERENCE_BUDGET = 4096

export type IdentityImageKind = 'avatar' | 'banner'

export const IDENTITY_IMAGE_SPECS: Record<
  IdentityImageKind,
  { maxWidth: number; maxHeight: number; square: boolean; quality: number; maxBytes: number }
> = {
  avatar: { maxWidth: 256, maxHeight: 256, square: true, quality: 0.82, maxBytes: 192 * 1024 },
  banner: { maxWidth: 1200, maxHeight: 400, square: false, quality: 0.82, maxBytes: 512 * 1024 },
}

export interface ImageSize {
  width: number
  height: number
}

export interface CropRect extends ImageSize {
  x: number
  y: number
}

export type ImageDataLike = {
  width: number
  height: number
  data: ArrayLike<number>
  name?: string
}

export type IdentityImageInput = File | Blob | ImageDataLike

export interface UploadIdentityImageOptions {
  kind: IdentityImageKind
  ownerId: string
  signal?: AbortSignal
  onProgress?: (event: unknown) => void
}

export interface IdentityImageUploadResult {
  reference: Record<string, unknown>
  previewUrl: string
  width: number
  height: number
  bytes: number
  name: string
}

function assertDimension(value: number, label: string) {
  if (!Number.isFinite(value) || value <= 0) throw Error(`${label} must be a positive number`)
}

/** Scale an image to fit inside maxWidth × maxHeight without upscaling. */
export function fitDimensions(width: number, height: number, maxWidth: number, maxHeight: number): ImageSize {
  assertDimension(width, 'width')
  assertDimension(height, 'height')
  assertDimension(maxWidth, 'maxWidth')
  assertDimension(maxHeight, 'maxHeight')
  const scale = Math.min(1, maxWidth / width, maxHeight / height)
  return {
    width: Math.max(1, Math.min(Math.floor(maxWidth), Math.round(width * scale))),
    height: Math.max(1, Math.min(Math.floor(maxHeight), Math.round(height * scale))),
  }
}

/** Largest centered crop matching the target aspect ratio. */
export function centeredCrop(width: number, height: number, aspect = 1): CropRect {
  assertDimension(width, 'width')
  assertDimension(height, 'height')
  assertDimension(aspect, 'aspect')
  if (width / height > aspect) {
    const cropWidth = Math.max(1, Math.min(width, Math.round(height * aspect)))
    return { x: Math.floor((width - cropWidth) / 2), y: 0, width: cropWidth, height }
  }
  const cropHeight = Math.max(1, Math.min(height, Math.round(width / aspect)))
  return { x: 0, y: Math.floor((height - cropHeight) / 2), width, height: cropHeight }
}

/** Throw unless the canonical JSON reference fits the protocol's 4096-byte budget. */
export function validateReferenceBudget(value: unknown, maxBytes = IDENTITY_REFERENCE_BUDGET): number {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw Error('Identity image reference must be an object.')
  let json: string
  try {
    json = canonicalJson(value)
  } catch (e) {
    throw Error('Identity image reference is not canonical JSON: ' + (e instanceof Error ? e.message : String(e)))
  }
  const bytes = new TextEncoder().encode(json).length
  if (bytes > maxBytes)
    throw Error(`Identity image reference is ${bytes} bytes; the protocol budget is ${maxBytes} bytes.`)
  return bytes
}

/** Two-letter initials fallback for avatars without an uploaded image. */
export function identityInitials(name: string | null | undefined): string {
  const parts = String(name ?? '')
    .trim()
    .split(/[\s._-]+/)
    .filter(Boolean)
  if (!parts.length) return '?'
  const first = Array.from(parts[0])[0] ?? ''
  if (parts.length === 1) return first.toUpperCase() || '?'
  const last = Array.from(parts[parts.length - 1])[0] ?? ''
  return (first + last).toUpperCase() || '?'
}

function canvasToBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) return reject(Error('Image encoding failed'))
        if (blob.type === 'image/webp') return resolve(blob)
        // Safari/iOS returns PNG for image/webp; fall back to JPEG for profiles.
        canvas.toBlob(
          (jpeg) => (jpeg ? resolve(jpeg) : reject(Error('Image encoding failed'))),
          'image/jpeg',
          quality,
        )
      },
      'image/webp',
      quality,
    )
  })
}

async function encodeCanvas(canvas: HTMLCanvasElement, quality: number, maxBytes: number): Promise<Blob> {
  let last: Blob | null = null
  for (const q of [quality, Math.max(0.45, quality - 0.17), 0.45]) {
    const blob = await canvasToBlob(canvas, q)
    last = blob
    if (blob.size <= maxBytes) return blob
  }
  if (!last) throw Error('Image encoding failed')
  return last
}

async function inputToFile(input: IdentityImageInput, kind: IdentityImageKind): Promise<File> {
  if (typeof File !== 'undefined' && input instanceof File) return input
  if (typeof Blob !== 'undefined' && input instanceof Blob) {
    return new File([input], `${kind}.webp`, { type: input.type || 'image/webp' })
  }
  const image = input as ImageDataLike
  assertDimension(image.width, 'width')
  assertDimension(image.height, 'height')
  const width = Math.floor(image.width)
  const height = Math.floor(image.height)
  if (!image.data || image.data.length < width * height * 4)
    throw Error('Image data is shorter than its declared dimensions')
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw Error('Could not create a canvas to prepare this image')
  ctx.putImageData(new ImageData(new Uint8ClampedArray(Array.from(image.data)), width, height), 0, 0)
  const blob = await canvasToBlob(canvas, 0.9)
  return new File([blob], image.name || `${kind}.webp`, { type: 'image/webp' })
}

export async function uploadIdentityImage(
  input: IdentityImageInput,
  opts: UploadIdentityImageOptions,
): Promise<IdentityImageUploadResult> {
  if (!opts.ownerId) throw Error('Unlock an identity before uploading a profile image.')
  const spec = IDENTITY_IMAGE_SPECS[opts.kind]
  const [{ prepareBrowserImage, makeThumbnail }, { mediaClient }] = await Promise.all([
    import('../media/image.ts'),
    import('../media/client.ts'),
  ])
  const file = await inputToFile(input, opts.kind)
  const prepared = await prepareBrowserImage(file)
  const source = await createImageBitmap(new Blob([prepared.bytes], { type: prepared.mime }))
  let bytes: Uint8Array
  let mime = 'image/webp'
  let dims: ImageSize
  let thumbnail: { bytes: Uint8Array; mime: string; width: number; height: number } | undefined
  try {
    const crop = spec.square
      ? centeredCrop(prepared.width, prepared.height, 1)
      : { x: 0, y: 0, width: prepared.width, height: prepared.height }
    dims = fitDimensions(crop.width, crop.height, spec.maxWidth, spec.maxHeight)
    const canvas = document.createElement('canvas')
    canvas.width = dims.width
    canvas.height = dims.height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw Error('Could not create a canvas to resize this image')
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(source, crop.x, crop.y, crop.width, crop.height, 0, 0, dims.width, dims.height)
    const blob = await encodeCanvas(canvas, spec.quality, spec.maxBytes)
    mime = blob.type === 'image/webp' || blob.type === 'image/png' || blob.type === 'image/jpeg' ? blob.type : 'image/webp'
    bytes = new Uint8Array(await blob.arrayBuffer())
    try {
      const resized = await createImageBitmap(canvas)
      try {
        const thumb = await makeThumbnail(resized, mime)
        thumbnail = {
          bytes: new Uint8Array(await thumb.blob.arrayBuffer()),
          mime: thumb.mime,
          width: thumb.width,
          height: thumb.height,
        }
      } finally {
        resized.close()
      }
    } catch {
      // Thumbnail is optional; MediaImage falls back to the full image.
    }
  } finally {
    source.close()
  }
  const ext = mime === 'image/png' ? '.png' : mime === 'image/jpeg' ? '.jpg' : '.webp'
  const base = prepared.name.replace(/\.[^.]+$/, '').slice(0, 80) || 'image'
  const name = `${opts.kind}-${base}${ext}`
  const out = await uploadPublicImage(
    mediaClient(),
    {
      name,
      mime,
      bytes,
      width: dims.width,
      height: dims.height,
      ...(thumbnail ? { thumbnail } : {}),
    },
    {
      context: socialMediaContext(opts.ownerId),
      signal: opts.signal,
      onProgress: opts.onProgress as ((event: any) => void) | undefined,
    },
  )
  const reference = out.reference as Record<string, unknown>
  validateReferenceBudget(reference)
  const previewUrl = URL.createObjectURL(new Blob([bytes as unknown as BlobPart], { type: mime }))
  return {
    reference,
    previewUrl,
    width: dims.width,
    height: dims.height,
    bytes: bytes.length,
    name,
  }
}

export function uploadIdentityAvatar(
  ownerId: string,
  input: IdentityImageInput,
  opts: Omit<UploadIdentityImageOptions, 'kind' | 'ownerId'> = {},
): Promise<IdentityImageUploadResult> {
  return uploadIdentityImage(input, { ...opts, kind: 'avatar', ownerId })
}

export function uploadIdentityBanner(
  ownerId: string,
  input: IdentityImageInput,
  opts: Omit<UploadIdentityImageOptions, 'kind' | 'ownerId'> = {},
): Promise<IdentityImageUploadResult> {
  return uploadIdentityImage(input, { ...opts, kind: 'banner', ownerId })
}
