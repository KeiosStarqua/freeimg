import { useCallback, useEffect, useRef, useState } from 'react'
import { FREEIMG_CONTEXT, decodeShareToken, imageId, postRef, socialMediaContext } from '@freeimg/core'
import { ArrowsClockwise, ImageBroken, Images } from '@phosphor-icons/react'
import { mediaClient } from '../media/client.ts'
import { statusFromError, type NetworkEvidence } from '../network/status.ts'
import { CopyButton, EmptyState, StatusBadge } from '../ui/components.tsx'

const HISTORY_KEY = 'freeimg.history.v1'
const MAX_CONCURRENT = 3

export type HistoryItem = {
  token: string
  name: string
  width: number | null
  height: number | null
  at: number
  authorId?: string
  postId?: string
}

// Opaque website iframe denies Web Storage; keep an in-session fallback.
let memoryHistory: HistoryItem[] = []

export function loadHistory(): HistoryItem[] {
  try {
    const raw = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]')
    if (Array.isArray(raw)) {
      return raw.filter((x) => x && typeof x.token === 'string').slice(0, 30)
    }
  } catch {}
  return memoryHistory.slice()
}

export function addHistory(item: HistoryItem) {
  memoryHistory = [item, ...memoryHistory.filter((x) => x.token !== item.token)].slice(0, 30)
  try {
    const items = loadHistory().filter((x) => x.token !== item.token)
    items.unshift(item)
    localStorage.setItem(HISTORY_KEY, JSON.stringify(items.slice(0, 30)))
  } catch {}
}

function relativeDate(at: number): string {
  if (!Number.isFinite(at) || at <= 0) return ''
  const mins = Math.floor((Date.now() - at) / 60000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  return new Date(at).toLocaleDateString()
}

export function HistoryPanel({
  version,
  onOpen,
  hideHeader,
  label = 'Library',
}: {
  version: number
  onOpen?: (token: string) => void
  hideHeader?: boolean
  label?: string
}) {
  const [items, setItems] = useState<HistoryItem[]>([])
  const [urls, setUrls] = useState<Record<string, string>>({})
  const [evidence, setEvidence] = useState<Record<string, NetworkEvidence>>({})

  const objectUrls = useRef(new Map<string, string>())
  const frames = useRef(new Map<string, HTMLElement>())
  const queue = useRef<string[]>([])
  const queued = useRef(new Set<string>())
  const tried = useRef(new Set<string>())
  const active = useRef(0)
  const alive = useRef(true)

  const pump = useCallback(() => {
    while (alive.current && active.current < MAX_CONCURRENT && queue.current.length > 0) {
      const token = queue.current.shift()!
      queued.current.delete(token)
      if (objectUrls.current.has(token) || tried.current.has(token)) continue
      tried.current.add(token)
      active.current++
      void (async () => {
        try {
          const reference = decodeShareToken(token)
          const item = loadHistory().find((x) => x.token === token)
          const context = item?.authorId ? socialMediaContext(item.authorId) : FREEIMG_CONTEXT
          const thumb = await mediaClient().thumbnail(reference, context, undefined)
          if (!alive.current) return
          if (thumb) {
            const url = URL.createObjectURL(new Blob([thumb.bytes], { type: thumb.mime }))
            objectUrls.current.set(token, url)
            setUrls((prev) => ({ ...prev, [token]: url }))
            setEvidence((prev) => ({ ...prev, [token]: { phase: 'verified', checkedAt: Date.now() } }))
          } else {
            setEvidence((prev) => ({
              ...prev,
              [token]: { phase: 'unavailable', detail: 'No thumbnail is stored for this image.' },
            }))
          }
        } catch (e) {
          if (!alive.current) return
          setEvidence((prev) => ({
            ...prev,
            [token]: { ...statusFromError(e), phase: 'unavailable' },
          }))
        } finally {
          active.current--
          pump()
        }
      })()
    }
  }, [])

  const enqueue = useCallback((token: string) => {
    if (!alive.current || objectUrls.current.has(token) || queued.current.has(token) || tried.current.has(token)) return
    queued.current.add(token)
    queue.current.push(token)
    pump()
  }, [pump])

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      queue.current = []
      queued.current.clear()
      for (const url of objectUrls.current.values()) URL.revokeObjectURL(url)
      objectUrls.current.clear()
    }
  }, [])

  useEffect(() => {
    setItems(loadHistory())
  }, [version])

  useEffect(() => {
    const observer = typeof IntersectionObserver === 'undefined'
      ? null
      : new IntersectionObserver((entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue
            const token = (entry.target as HTMLElement).dataset.token
            observer?.unobserve(entry.target)
            if (token) enqueue(token)
          }
        }, { rootMargin: '200px' })

    for (const [token, el] of frames.current) {
      if (objectUrls.current.has(token) || queued.current.has(token) || tried.current.has(token)) continue
      if (observer) observer.observe(el)
      else enqueue(token)
    }
    return () => observer?.disconnect()
  }, [items, enqueue])

  function retry(token: string) {
    tried.current.delete(token)
    setEvidence((prev) => {
      const next = { ...prev }
      delete next[token]
      return next
    })
    enqueue(token)
  }

  function open(item: HistoryItem) {
    if (item.authorId && item.postId) {
      location.hash = '#/p/' + postRef(item.authorId, item.postId)
      return
    }
    if (onOpen) onOpen(item.token)
    else location.hash = '#i=' + item.token
  }

  const base = typeof location === 'undefined' ? '' : location.href.split('#')[0]

  return (
    <section className="f-section f-section--plain" aria-label={label}>
      {!hideHeader && (
        <div className="f-page-head">
          <h2 id="f-library-title" className="f-section-title">Library</h2>
          <p className="f-page-sub">Images uploaded from this device. Only share references are stored locally, never image bytes or keys.</p>
        </div>
      )}
      {items.length === 0 ? (
        <EmptyState
          icon={<Images size={28} aria-hidden="true" />}
          title="No uploads on this device yet"
          description="Upload an image to create a shareable Freenet link, then revisit it here with its current retrieval status."
          action={<a className="f-btn f-btn--primary" href="#upload">Upload an image</a>}
        />
      ) : (
        <div className="f-grid">
          {items.map((item) => {
            const url = urls[item.token]
            const state: NetworkEvidence = evidence[item.token] ?? { phase: 'local' }
            const dims = item.width && item.height ? `${item.width}×${item.height}` : ''
            const when = relativeDate(item.at)
            const meta = [dims, when].filter(Boolean).join(' · ')
            const label = imageId(item.postId || item.token)
            return (
              <article className="f-media-card" key={item.token}>
                <button
                  type="button"
                  className="f-media-frame"
                  data-token={item.token}
                  ref={(el) => {
                    if (el) frames.current.set(item.token, el)
                    else frames.current.delete(item.token)
                  }}
                  onClick={() => open(item)}
                  aria-label={`Open ${label}`}
                >
                  {url ? (
                    <img className="f-media-img" src={url} alt={label} loading="lazy" />
                  ) : (
                    <div className="f-media-placeholder">
                      {state.phase === 'local'
                        ? <span className="f-skeleton" aria-hidden="true" />
                        : <ImageBroken size={28} aria-hidden="true" />}
                    </div>
                  )}
                  <span className="f-media-status">
                    <StatusBadge evidence={state} compact />
                  </span>
                </button>
                <div className="f-media-caption">
                  <p className="f-media-title">{label}</p>
                  <div className="f-media-foot">
                    <span className="f-meta" title={new Date(item.at).toLocaleString()}>{meta}</span>
                    <div className="f-actions">
                      {state.phase !== 'local' && state.phase !== 'verified' && (
                        <button type="button" className="f-btn f-btn--ghost" onClick={() => retry(item.token)}>
                          <ArrowsClockwise size={16} aria-hidden="true" />
                          Retry
                        </button>
                      )}
                      <CopyButton
                        value={
                          item.authorId && item.postId
                            ? base + '#/p/' + postRef(item.authorId, item.postId)
                            : base + '#i=' + item.token
                        }
                        label="Copy link"
                      />
                    </div>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
