import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Eye, ImageBroken } from '@phosphor-icons/react'
import { imageId, postRef } from '@freeimg/core'
import { mediaClient } from '../media/client.ts'
import { statusFromError, type NetworkEvidence } from '../network/status.ts'
import type { IdentityState, PostState } from './types.ts'
import { readIdentityFresh } from './transport.ts'
import { shortTime } from './store.ts'
import { identityInitials } from './avatar.ts'
import { formatViewCount } from './views.ts'

const identityCache = new Map<string, IdentityState>()
const identityMissingUntil = new Map<string, number>()
const IDENTITY_MISSING_TTL_MS = 15_000
const identityInflight = new Map<string, Promise<IdentityState | null>>()
const identityListeners = new Set<() => void>()

function notifyIdentityCache() {
  for (const listener of identityListeners) listener()
}

export function clearIdentityCache(id?: string, next?: IdentityState | null) {
  if (id) {
    identityCache.delete(id)
    identityInflight.delete(id)
    if (next === undefined) {
      identityMissingUntil.delete(id)
    } else if (next === null) {
      identityMissingUntil.set(id, Date.now() + IDENTITY_MISSING_TTL_MS)
    } else {
      identityCache.set(id, next)
      identityMissingUntil.delete(id)
    }
  } else {
    identityCache.clear()
    identityMissingUntil.clear()
    identityInflight.clear()
  }
  notifyIdentityCache()
}

export async function loadIdentityState(id: string): Promise<IdentityState | null> {
  const cached = identityCache.get(id)
  if (cached) return cached
  const missingUntil = identityMissingUntil.get(id)
  if (missingUntil && missingUntil > Date.now()) return null
  let task = identityInflight.get(id)
  if (!task) {
    task = readIdentityFresh(id)
      .then((state) => {
        if (!state) {
          identityMissingUntil.set(id, Date.now() + IDENTITY_MISSING_TTL_MS)
          return null
        }
        const identity = state as unknown as IdentityState
        identityCache.set(id, identity)
        identityMissingUntil.delete(id)
        return identity
      })
      .finally(() => {
        identityInflight.delete(id)
      })
    identityInflight.set(id, task)
  }
  return task
}

export function useIdentityState(id: string): IdentityState | null {
  const [state, setState] = useState<IdentityState | null>(() => identityCache.get(id) ?? null)
  const [version, setVersion] = useState(0)
  useEffect(() => {
    const listener = () => setVersion((v) => v + 1)
    identityListeners.add(listener)
    return () => {
      identityListeners.delete(listener)
    }
  }, [])
  useEffect(() => {
    let alive = true
    setState(identityCache.get(id) ?? null)
    loadIdentityState(id)
      .then((next) => {
        if (alive) setState(next)
      })
      .catch(() => {
        if (alive) setState(identityCache.get(id) ?? null)
      })
    return () => {
      alive = false
    }
  }, [id, version])
  return state
}

export function useMediaAsset(
  reference: Record<string, unknown> | undefined,
  ownerId: string,
  prefer: 'thumbnail' | 'full' = 'thumbnail',
) {
  const [asset, setAsset] = useState<{ url: string | null; status: 'idle' | 'loading' | 'ready' | 'error' }>({
    url: null,
    status: reference ? 'loading' : 'idle',
  })
  useEffect(() => {
    if (!reference) {
      setAsset({ url: null, status: 'idle' })
      return
    }
    let alive = true
    let objectUrl: string | null = null
    setAsset({ url: null, status: 'loading' })
    const context = { conversationId: 'fimgur', authorId: ownerId, epoch: 0 }
    const load = async () => {
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const fm = mediaClient()
          if (prefer === 'thumbnail') {
            const thumb = await fm.thumbnail(reference as any, context as any, undefined)
            if (!alive) return
            if (thumb) {
              objectUrl = URL.createObjectURL(new Blob([thumb.bytes], { type: thumb.mime }))
              setAsset({ url: objectUrl, status: 'ready' })
              return
            }
          }
          const out = await fm.download(reference as any, context as any, undefined)
          if (!alive) return
          objectUrl = URL.createObjectURL(new Blob([out.bytes], { type: out.manifest.mime }))
          setAsset({ url: objectUrl, status: 'ready' })
          return
        } catch {
          if (!alive) return
          if (attempt === 0) {
            await new Promise((resolve) => setTimeout(resolve, 1000))
            continue
          }
          if (alive) setAsset({ url: null, status: 'error' })
        }
      }
    }
    void load()
    return () => {
      alive = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [reference, ownerId, prefer])
  return asset
}

export function MediaImage({
  reference,
  ownerId,
  alt,
  className,
  prefer = 'thumbnail',
}: {
  reference: Record<string, unknown>
  ownerId: string
  alt: string
  className?: string
  prefer?: 'thumbnail' | 'full'
}) {
  const asset = useMediaAsset(reference, ownerId, prefer)
  if (asset.url && asset.status === 'ready')
    return <img className={className} src={asset.url} alt={alt} loading="lazy" />
  if (asset.status === 'error')
    return (
      <span
        className={'f-media-placeholder' + (className ? ' ' + className : '')}
        role="img"
        aria-label={alt}
      >
        <ImageBroken size={18} aria-hidden="true" />
      </span>
    )
  return (
    <span
      className={'f-skeleton' + (className ? ' ' + className : '')}
      role="img"
      aria-label={alt}
      aria-busy="true"
    />
  )
}

export function IdentityAvatar({
  identityId,
  size = 32,
  className,
  link = true,
  fallbackLabel,
}: {
  identityId: string
  size?: number
  className?: string
  link?: boolean
  fallbackLabel?: string
}) {
  const state = useIdentityState(identityId)
  const name = state?.displayName || state?.username || fallbackLabel || ''
  const label = fallbackLabel || state?.displayName || state?.username || `@${identityId.slice(0, 8)}`
  const asset = useMediaAsset(state?.avatar, identityId, 'thumbnail')
  const showImage = !!(state?.avatar && asset.url && asset.status === 'ready')
  const style: CSSProperties = {
    width: size,
    height: size,
    flex: 'none',
    fontSize: Math.max(10, Math.round(size * 0.4)),
  }
  const classes =
    'f-identity-avatar' +
    (showImage ? ' f-identity-avatar--image' : ' f-identity-avatar--fallback') +
    (className ? ' ' + className : '')
  const body = showImage ? (
    <img className="f-identity-avatar-img" src={asset.url!} alt="" loading="lazy" />
  ) : (
    <span className="f-identity-avatar-initials" aria-hidden="true">
      {identityInitials(name)}
    </span>
  )
  const title = state ? `@${state.username}${state.displayName ? ` · ${state.displayName}` : ''}` : identityId
  if (!link)
    return (
      <span className={classes} style={style} title={title} role="img" aria-label={label}>
        {body}
      </span>
    )
  return (
    <a className={classes} style={style} href={'#/u/' + identityId} title={title} aria-label={`View profile ${label}`}>
      {body}
    </a>
  )
}

export function IdentityBanner({
  identityId,
  className,
  alt,
}: {
  identityId: string
  className?: string
  alt?: string
}) {
  const state = useIdentityState(identityId)
  const banner = state?.banner
  const asset = useMediaAsset(banner, identityId, 'full')
  if (!banner || asset.status === 'error') return null
  const label = alt || `${state?.displayName || state?.username || 'Profile'} banner`
  const classes = 'f-identity-banner' + (className ? ' ' + className : '')
  return (
    <div className={classes}>
      {asset.url && asset.status === 'ready' ? (
        <img className="f-identity-banner-img" src={asset.url} alt={label} />
      ) : (
        <span
          className="f-skeleton f-identity-banner-skeleton"
          role="img"
          aria-label={label}
          aria-busy="true"
        />
      )}
    </div>
  )
}

export function IdentityName({
  id,
  link = true,
  showId = false,
  showAvatar = false,
}: {
  id: string
  link?: boolean
  showId?: boolean
  showAvatar?: boolean
}) {
  const state = useIdentityState(id)
  const label = state
    ? `@${state.username}${state.displayName ? ` · ${state.displayName}` : ''}`
    : showId
      ? `@${id.slice(0, 8)}`
      : id.slice(0, 8) + '…'
  if (!showAvatar) {
    if (!link)
      return (
        <span className="f-identity-name" title={id}>
          {label}
        </span>
      )
    return (
      <a className="f-identity-name" href={'#/u/' + id} title={id}>
        {label}
      </a>
    )
  }
  const content = (
    <>
      <IdentityAvatar identityId={id} size={20} link={false} />
      <span>{label}</span>
    </>
  )
  if (!link)
    return (
      <span className="f-identity-name f-identity-name--avatar" title={id}>
        {content}
      </span>
    )
  return (
    <a className="f-identity-name f-identity-name--avatar" href={'#/u/' + id} title={id}>
      {content}
    </a>
  )
}

const MEDIA_LOAD_CONCURRENCY = 4
let mediaLoadsActive = 0
const mediaLoadQueue: (() => void)[] = []

function scheduleMediaLoad(task: () => Promise<void>) {
  const run = () => {
    mediaLoadsActive++
    void task().finally(() => {
      mediaLoadsActive--
      mediaLoadQueue.shift()?.()
    })
  }
  if (mediaLoadsActive < MEDIA_LOAD_CONCURRENCY) run()
  else mediaLoadQueue.push(run)
}

export function LazyMedia({
  reference,
  context,
  alt,
  fit = 'cover',
  full = false,
  onOpen,
  tone = false,
  style,
}: {
  reference: Record<string, unknown>
  context: { conversationId: string; authorId: string; epoch: number }
  alt: string
  fit?: 'cover' | 'contain'
  full?: boolean
  onOpen?: () => void
  tone?: boolean
  style?: CSSProperties
}) {
  const frameRef = useRef<HTMLButtonElement>(null)
  const urlRef = useRef<string | null>(null)
  const [url, setUrl] = useState<string | null>(null)
  const [evidence, setEvidence] = useState<NetworkEvidence>({ phase: 'local' })

  useEffect(() => {
    let alive = true
    let started = false
    const load = () => {
      if (started) return
      started = true
      scheduleMediaLoad(async () => {
        try {
          if (!alive) return
          const fm = mediaClient()
          if (full) {
            const out = await fm.download(reference as any, context as any, undefined)
            if (!alive) return
            const next = URL.createObjectURL(new Blob([out.bytes], { type: out.manifest.mime }))
            urlRef.current = next
            setUrl(next)
            setEvidence({ phase: 'verified', checkedAt: Date.now() })
          } else {
            const thumb = await fm.thumbnail(reference as any, context as any, undefined)
            if (!alive) return
            if (thumb) {
              const next = URL.createObjectURL(new Blob([thumb.bytes], { type: thumb.mime }))
              urlRef.current = next
              setUrl(next)
              setEvidence({ phase: 'verified', checkedAt: Date.now() })
            } else {
              setEvidence({ phase: 'unavailable', detail: 'No thumbnail is stored for this image.' })
            }
          }
        } catch (e) {
          if (alive) setEvidence({ ...statusFromError(e), phase: 'unavailable' })
        }
      })
    }
    const el = frameRef.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      load()
    } else {
      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue
            observer.disconnect()
            load()
          }
        },
        { rootMargin: '200px' },
      )
      observer.observe(el)
      return () => {
        alive = false
        observer.disconnect()
        if (urlRef.current) URL.revokeObjectURL(urlRef.current)
        urlRef.current = null
      }
    }
    return () => {
      alive = false
      if (urlRef.current) URL.revokeObjectURL(urlRef.current)
      urlRef.current = null
    }
  }, [reference, context.conversationId, context.authorId, context.epoch, full])

  return (
    <button
      ref={frameRef}
      type="button"
      className={'f-media-frame' + (tone ? ' f-media-frame--tone' : '')}
      style={style}
      onClick={onOpen}
      disabled={!onOpen}
      aria-label={onOpen ? `Open ${alt}` : alt}
    >
      {url ? (
        <img
          className={'f-media-img' + (fit === 'contain' ? ' f-media-img--contain' : '')}
          src={url}
          alt={alt}
          loading="lazy"
        />
      ) : evidence.phase === 'local' || evidence.phase === 'publishing' ? (
        <span className="f-skeleton" aria-hidden="true" />
      ) : (
        <span className="f-media-placeholder">
          <ImageBroken size={26} aria-hidden="true" />
          <span>{evidence.detail || 'Unavailable when last checked'}</span>
        </span>
      )}
    </button>
  )
}

type PostGridLayout = 'grid' | 'masonry' | 'lead'

const PLACEHOLDER_TONES = [
  ['var(--f-accent-violet)', 'var(--f-accent-pink)'],
  ['var(--f-accent-blue)', 'var(--f-accent-cyan)'],
  ['var(--f-accent-amber)', 'var(--f-accent-pink)'],
  ['var(--f-accent-green)', 'var(--f-accent-cyan)'],
  ['var(--f-accent-pink)', 'var(--f-accent-amber)'],
  ['var(--f-accent-cyan)', 'var(--f-accent-blue)'],
] as const

// Stable per-post palette for the loading placeholder gradient; no bytes needed.
function placeholderTone(seed: string): CSSProperties {
  let hash = 0
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0
  const pair = PLACEHOLDER_TONES[hash % PLACEHOLDER_TONES.length]
  return {
    '--ph-a': pair[0],
    '--ph-b': pair[1],
    '--ph-angle': `${hash % 2 ? 145 : 35}deg`,
  } as CSSProperties
}

// Explore keeps the real media aspect ratio (clamped) so masonry columns vary
// naturally without cropping tall or wide posts to a fixed box.
function masonryStyle(post: PostState): CSSProperties {
  const item = post.items[0]
  const w = Number(item?.width)
  const h = Number(item?.height)
  const ratio = w > 0 && h > 0 ? Math.min(1.9, Math.max(0.72, w / h)) : 1.25
  return {
    ...placeholderTone(post.postId),
    aspectRatio: String(Number(ratio.toFixed(3))),
  } as CSSProperties
}

export function PostGrid({
  posts,
  empty,
  layout = 'grid',
  viewCounts,
}: {
  posts: PostState[]
  empty?: ReactNode
  layout?: PostGridLayout
  viewCounts?: Record<string, number>
}) {
  if (!posts.length) return <>{empty ?? null}</>
  const containerClass = layout === 'masonry' ? 'f-masonry' : layout === 'lead' ? 'f-explore-lead' : 'f-grid'
  return (
    <div className={containerClass}>
      {posts.map((post) => {
        const href = '#/p/' + postRef(post.authorId, post.postId)
        const shownTags = post.tags.slice(0, 3)
        const views = viewCounts?.[post.authorId + '/' + post.postId]
        const explore = layout !== 'grid'
        const cardClass =
          'f-media-card' + (layout === 'masonry' ? ' f-media-card--masonry' : layout === 'lead' ? ' f-media-card--lead' : '')
        return (
          <article className={cardClass} key={post.authorId + '/' + post.postId}>
            <LazyMedia
              reference={post.items[0]?.reference ?? {}}
              context={{ conversationId: 'fimgur', authorId: post.authorId, epoch: 0 }}
              alt={imageId(post.postId)}
              tone={explore}
              style={layout === 'masonry' ? masonryStyle(post) : explore ? placeholderTone(post.postId) : undefined}
              onOpen={() => {
                location.hash = href
              }}
            />
            <div className="f-media-caption">
              <a className="f-media-title" href={href}>
                {imageId(post.postId)}
              </a>
              <div className="f-media-meta">
                <IdentityAvatar identityId={post.authorId} size={20} />
                <span className="f-media-author">
                  <IdentityName id={post.authorId} />
                </span>
                <span className="f-meta f-media-time">{shortTime(post.createdAt)}</span>
              </div>
              {views !== undefined && (
                <span
                  className="f-meta f-media-views"
                  aria-label={`${views} view${views === 1 ? '' : 's'}`}
                >
                  <Eye size={14} aria-hidden="true" /> {formatViewCount(views)} views
                </span>
              )}
              {shownTags.length > 0 && (
                <div className="f-media-tags">
                  {shownTags.map((tag) => (
                    <a key={tag} className="f-tag" href={'#/tag/' + tag}>
                      #{tag}
                    </a>
                  ))}
                  {post.tags.length > shownTags.length && (
                    <span className="f-meta">+{post.tags.length - shownTags.length}</span>
                  )}
                </div>
              )}
            </div>
          </article>
        )
      })}
    </div>
  )
}

const MASONRY_SKELETON_RATIOS = [0.82, 1.4, 1, 1.55, 0.9, 1.3, 1.6, 0.78, 1.1]

export function PostGridSkeleton({
  count = 8,
  layout = 'grid',
}: {
  count?: number
  layout?: 'grid' | 'masonry'
}) {
  const masonry = layout === 'masonry'
  return (
    <div className={masonry ? 'f-masonry' : 'f-grid'} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div className={'f-media-card f-skeleton-card' + (masonry ? ' f-media-card--masonry' : '')} key={i}>
          <div
            className={'f-skeleton f-skeleton-media' + (masonry ? ' f-skeleton-media--tone' : '')}
            style={
              masonry
                ? {
                    ...placeholderTone('skeleton-' + i),
                    aspectRatio: String(MASONRY_SKELETON_RATIOS[i % MASONRY_SKELETON_RATIOS.length]),
                  }
                : undefined
            }
          />
          <div className="f-media-caption">
            <div className="f-skeleton f-skeleton-line" style={{ width: '72%' }} />
            <div className="f-skeleton f-skeleton-line f-skeleton-line--sm" style={{ width: '48%' }} />
            <div className="f-skeleton f-skeleton-line f-skeleton-line--sm" style={{ width: '34%' }} />
          </div>
        </div>
      ))}
    </div>
  )
}
