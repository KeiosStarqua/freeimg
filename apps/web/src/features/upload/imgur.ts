// Direct Imgur image URLs only; the browser fetches the bytes locally so the
// upload flow can re-encode them like any other file (EXIF/GPS stripped).
const MAX_BYTES = 20 * 1024 * 1024
const SUPPORTED_IMAGE = /^image\/(png|jpeg|webp|gif)$/
const IMGUR_PATH = /^\/[A-Za-z0-9_-]+\.(?:jpe?g|png|gif|webp)$/i

export function parseImgurImageUrl(text: string): string | null {
  const trimmed = text.trim()
  if (!trimmed || /\s/.test(trimmed)) return null
  let url: URL
  try {
    url = new URL(trimmed)
  } catch {
    return null
  }
  if (
    url.protocol !== 'https:' ||
    url.hostname !== 'i.imgur.com' ||
    url.port ||
    url.username ||
    url.password ||
    !IMGUR_PATH.test(url.pathname)
  ) {
    return null
  }
  return url.origin + url.pathname
}

export async function fetchImgurImage(
  text: string,
  fetchImpl: typeof fetch = fetch,
): Promise<File> {
  const url = parseImgurImageUrl(text)
  if (!url) {
    throw Error('Paste a direct Imgur image URL like https://i.imgur.com/7MU7N0W.jpeg')
  }
  let res: Response
  try {
    res = await fetchImpl(url, { mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer' })
  } catch {
    throw Error(
      'Could not fetch the Imgur image. Freenet’s website sandbox blocks external downloads — run the local app at http://127.0.0.1:8789 (pnpm start) or choose the image file directly.',
    )
  }
  if (!res.ok) throw Error(`Imgur returned HTTP ${res.status}`)
  const length = Number(res.headers.get('content-length') || 0)
  if (Number.isFinite(length) && length > MAX_BYTES) {
    throw Error('Imgur image exceeds the 20 MiB limit')
  }
  const type = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase()
  if (!SUPPORTED_IMAGE.test(type)) {
    throw Error('That Imgur URL is not a PNG, JPEG, WebP or GIF image')
  }
  const blob = await res.blob()
  if (blob.size > MAX_BYTES) throw Error('Imgur image exceeds the 20 MiB limit')
  const name = new URL(url).pathname.split('/').pop() || 'imgur-image'
  return new File([blob], name, { type })
}
