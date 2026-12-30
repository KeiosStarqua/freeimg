// @freeimg/embed: load a public Freeimg image on another Freenet website.
import { FREEIMG_CONTEXT, decodeShareToken, parseFreeimgRoute } from '@freeimg/core'
import {
  FreeMedia,
  MemoryStore,
  FreenetMediaTransport,
  WASM_CODE_HASH,
  decodeReference,
  openFreenetWs,
} from '@freeimg/media'
import { FreeimgSocial, FreenetSocialTransport, SOCIAL_WASM_CODE_HASH } from '@freeimg/protocol'

export interface MediaContext {
  conversationId: string
  authorId: string
  epoch: number
}

export interface MediaReader {
  download(
    reference: Record<string, unknown>,
    context: MediaContext,
    signal?: AbortSignal,
  ): Promise<{
    bytes: Uint8Array
    manifest: { mime: string; width?: number | null; height?: number | null }
  }>
}

export interface PostReader {
  readPost(authorId: string, postId: string): Promise<Record<string, unknown> | null>
}

export interface EmbedOptions {
  /** Owner pubkey for a social media reference; defaults to legacy "fimgur". */
  authorId?: string
  conversationId?: string
  epoch?: number
  /** Freenet node websocket URL; defaults to same-origin /v1/contract/command. */
  wsUrl?: string
  timeoutMs?: number
  signal?: AbortSignal
  /** Advanced/testing overrides. */
  media?: MediaReader
  social?: PostReader
}

export interface FreeimgImage {
  /** Blob URL ready for <img src>; call revoke() when done. */
  url: string
  bytes: Uint8Array
  mime: string
  width: number | null
  height: number | null
  size: number
  reference: Record<string, unknown>
  revoke(): void
}

const mediaClients = new Map<string, MediaReader>()
const socialClients = new Map<string, PostReader>()

function wsEndpoint(wsUrl?: string): string {
  if (wsUrl) return wsUrl
  if (typeof location === 'undefined') throw new Error('Freenet node websocket URL is required outside a browser')
  return (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/v1/contract/command'
}

async function defaultMedia(options: EmbedOptions): Promise<MediaReader> {
  const url = wsEndpoint(options.wsUrl)
  const timeoutMs = options.timeoutMs ?? 30_000
  const key = url + '|' + timeoutMs
  const cached = mediaClients.get(key)
  if (cached) return cached
  const { default: wasm } = await import('@freeimg/contract-artifacts/freeimg-media-object.wasm')
  const client = new FreeMedia({
    transport: new FreenetMediaTransport({
      client: null,
      wasm,
      wasmHash: WASM_CODE_HASH,
      connect: () => openFreenetWs(url),
      timeoutMs,
    } as any),
    store: new MemoryStore(),
    retryAttempts: 2,
    retryBaseMs: 700,
  }) as unknown as MediaReader
  mediaClients.set(key, client)
  return client
}

async function defaultSocial(options: EmbedOptions): Promise<PostReader> {
  const url = wsEndpoint(options.wsUrl)
  const timeoutMs = options.timeoutMs ?? 45_000
  const key = url + '|' + timeoutMs
  const cached = socialClients.get(key)
  if (cached) return cached
  const { default: wasm } = await import('@freeimg/contract-artifacts/freeimg-social-object.wasm')
  const client = new FreeimgSocial(
    new FreenetSocialTransport({
      wasm,
      wasmHash: SOCIAL_WASM_CODE_HASH,
      client: null,
      connect: () => openFreenetWs(url),
      timeoutMs,
    } as any),
  ) as unknown as PostReader
  socialClients.set(key, client)
  return client
}

function contextFor(options: EmbedOptions, authorId = options.authorId ?? FREEIMG_CONTEXT.authorId): MediaContext {
  return {
    conversationId: options.conversationId ?? FREEIMG_CONTEXT.conversationId,
    authorId,
    epoch: options.epoch ?? FREEIMG_CONTEXT.epoch,
  }
}

type Resolved = { reference: Record<string, unknown>; context: MediaContext }

async function resolveInput(input: string | Record<string, unknown>, options: EmbedOptions): Promise<Resolved> {
  if (typeof input !== 'string') {
    decodeReference(input)
    return { reference: input, context: contextFor(options) }
  }
  const text = input.trim()
  if (text.startsWith('{')) {
    const reference = JSON.parse(text) as Record<string, unknown>
    decodeReference(reference)
    return { reference, context: contextFor(options) }
  }
  const route = parseFreeimgRoute(text)
  if (route?.name === 'post') {
    const social = options.social ?? (await defaultSocial(options))
    const post = await social.readPost(route.authorId, route.postId)
    if (!post) throw new Error('Freeimg post not found')
    if (post.status === 'deleted') throw new Error('Freeimg post was deleted')
    const items = Array.isArray(post.items) ? (post.items as Array<Record<string, unknown>>) : []
    const item = items.find((it) => it && it.reference && (it.kind === 'image' || it.kind === 'gif')) ?? items[0]
    const reference = item?.reference as Record<string, unknown> | undefined
    if (!reference || typeof reference !== 'object') throw new Error('Freeimg post has no image reference')
    decodeReference(reference)
    return { reference, context: contextFor(options, route.authorId) }
  }
  const token = route?.name === 'media' ? route.token : text
  if (route && route.name !== 'media') throw new Error('Unsupported Freeimg link')
  return { reference: decodeShareToken(token), context: contextFor(options) }
}

/**
 * Download and verify a public Freeimg image and return a blob URL for <img>.
 * Accepts a `#i=<token>` / `#/i/<token>` link, a `#/p/<author>:<post>` post
 * link, a raw share token, a media reference object, or its JSON string.
 */
export async function loadFreeimgImage(
  input: string | Record<string, unknown>,
  options: EmbedOptions = {},
): Promise<FreeimgImage> {
  const { reference, context } = await resolveInput(input, options)
  const media = options.media ?? (await defaultMedia(options))
  const out = await media.download(reference, context, options.signal)
  const url = URL.createObjectURL(new Blob([out.bytes], { type: out.manifest.mime }))
  const revoke = () => URL.revokeObjectURL(url)
  return {
    url,
    bytes: out.bytes,
    mime: out.manifest.mime,
    width: out.manifest.width ?? null,
    height: out.manifest.height ?? null,
    size: out.bytes.length,
    reference,
    revoke,
  }
}
