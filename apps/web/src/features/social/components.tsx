import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ImageBroken } from '@phosphor-icons/react'
import { postRef } from '@fimgur/core'
import { mediaClient } from '../media/client.ts'
import { statusFromError, type NetworkEvidence } from '../network/status.ts'
import type { IdentityState, PostState } from './types.ts'
import { socialClient } from './transport.ts'
import { shortTime } from './store.ts'

const identityCache = new Map<string, IdentityState | null>()
const identityInflight = new Map<string, Promise<IdentityState | null>>()

export function clearIdentityCache(id?: string) {
  if (id) {
    identityCache.delete(id)
    identityInflight.delete(id)
  } else {
    identityCache.clear()
    identityInflight.clear()
  }
}

export async function loadIdentityState(id: string): Promise<IdentityState | null> {
  if (identityCache.has(id)) return identityCache.get(id) ?? null
  let task = identityInflight.get(id)
  if (!task) {
    task = socialClient()
      .readIdentity(id)
      .then((state) => (state ? (state as unknown as IdentityState) : null))
      .catch(() => null)
      .then((state) => {
        identityCache.set(id, state)
        identityInflight.delete(id)
        return state
      })
    identityInflight.set(id, task)
  }
  return task
}

export function IdentityName({
  id,
  link = true,
  showId = false,
}: {
  id: string
  link?: boolean
  showId?: boolean
}) {
  const [state, setState] = useState<IdentityState | null>(() => identityCache.get(id) ?? null)
  useEffect(() => {
    let alive = true
    loadIdentityState(id).then((next) => {
      if (alive) setState(next)
    })
    return () => {
      alive = false
    }
  }, [id])
  const label = state
    ? `@${state.username}${state.displayName ? ` · ${state.displayName}` : ''}`
    : showId
      ? `@${id.slice(0, 8)}`
      : id.slice(0, 8) + '…'
  if (!link) return <span title={id}>{label}</span>
  return (
    <a href={'#/u/' + id} title={id}>
      {label}
    </a>
  )
}

export function LazyMedia({
  reference,
  context,
  alt,
  fit = 'cover',
  onOpen,
}: {
  reference: Record<string, unknown>
  context: { conversationId: string; authorId: string; epoch: number }
  alt: string
  fit?: 'cover' | 'contain'
  onOpen?: () => void
}) {
  const frameRef = useRef<HTMLButtonElement>(null)
  const urlRef = useRef<string | null>(null)
  const [url, setUrl] = useState<string | null>(null)
  const [evidence, setEvidence] = useState<NetworkEvidence>({ phase: 'local' })

  useEffect(() => {
    let alive = true
    let started = false
    const load = async () => {
      if (started) return
      started = true
      try {
        const thumb = await mediaClient().thumbnail(reference as any, context as any, undefined)
        if (!alive) return
        if (thumb) {
          const next = URL.createObjectURL(new Blob([thumb.bytes], { type: thumb.mime }))
          urlRef.current = next
          setUrl(next)
          setEvidence({ phase: 'verified', checkedAt: Date.now() })
        } else {
          setEvidence({ phase: 'unavailable', detail: 'No thumbnail is stored for this image.' })
        }
      } catch (e) {
        if (alive) setEvidence({ ...statusFromError(e), phase: 'unavailable' })
      }
    }
    const el = frameRef.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      void load()
    } else {
      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue
            observer.disconnect()
            void load()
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
  }, [reference, context.conversationId, context.authorId, context.epoch])

  return (
    <button
      ref={frameRef}
      type="button"
      className="f-media-frame"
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

export function PostGrid({
  posts,
  empty,
}: {
  posts: PostState[]
  empty?: ReactNode
}) {
  if (!posts.length) return <>{empty ?? null}</>
  return (
    <div className="f-grid">
      {posts.map((post) => {
        const href = '#/p/' + postRef(post.authorId, post.postId)
        return (
          <article className="f-media-card" key={post.authorId + '/' + post.postId}>
            <LazyMedia
              reference={post.items[0]?.reference ?? {}}
              context={{ conversationId: 'fimgur', authorId: post.authorId, epoch: 0 }}
              alt={post.title || 'Post image'}
              onOpen={() => {
                location.hash = href
              }}
            />
            <div className="f-media-caption">
              <a className="f-media-title" href={href}>
                {post.title || 'Untitled'}
              </a>
              <div className="f-media-foot">
                <span className="f-meta">
                  <IdentityName id={post.authorId} link={false} /> · {shortTime(post.createdAt)}
                </span>
              </div>
              {post.tags.length > 0 && (
                <div className="f-row">
                  {post.tags.slice(0, 4).map((tag) => (
                    <a key={tag} className="f-tag" href={'#/tag/' + tag}>
                      #{tag}
                    </a>
                  ))}
                </div>
              )}
            </div>
          </article>
        )
      })}
    </div>
  )
}
