import { useEffect, useRef, useState } from 'react'
import {
  ArrowsClockwise,
  ArrowsIn,
  ArrowsOut,
  DownloadSimple,
  ImageBroken,
  MagnifyingGlassMinus,
  MagnifyingGlassPlus,
  X,
} from '@phosphor-icons/react'
import { FREEIMG_CONTEXT, decodeShareToken } from '@freeimg/core'
import { mediaClient } from '../media/client.ts'
import { describeShareError, formatBytes, statusFromError, type NetworkEvidence } from '../network/status.ts'
import { ContractDetails, CopyButton, EmptyState, IconButton, StatusBadge } from '../ui/components.tsx'

type ViewState = {
  evidence: NetworkEvidence
  message: string
  isError: boolean
  imageUrl: string | null
  downloadUrl: string | null
  downloadName: string
  name: string
  width: number | null
  height: number | null
  ratio: string | null
  preview: boolean
}

const INITIAL: ViewState = {
  evidence: { phase: 'unknown', detail: 'No retrieval observation yet' },
  message: 'Retrieving image from Freenet…',
  isError: false,
  imageUrl: null,
  downloadUrl: null,
  downloadName: 'image.webp',
  name: 'Shared image',
  width: null,
  height: null,
  ratio: null,
  preview: false,
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'

function hex(bytes: unknown): string | undefined {
  return bytes instanceof Uint8Array
    ? Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
    : undefined
}

export function ViewerPanel({
  token,
  reference: sourceReference,
  context = FREEIMG_CONTEXT,
  title,
  shareLink: providedShareLink,
  onClose,
}: {
  token?: string
  reference?: Record<string, unknown>
  context?: { conversationId: string; authorId: string; epoch: number }
  title?: string
  shareLink?: string
  onClose?: () => void
}) {
  const [state, setState] = useState<ViewState>(INITIAL)
  const [attempt, setAttempt] = useState(0)
  const [zoom, setZoom] = useState(1)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const backdropRef = useRef<HTMLDivElement>(null)
  const viewerRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const restoreRef = useRef<HTMLElement | null>(null)

  function close() {
    if (onClose) {
      onClose()
      return
    }
    if (location.hash) location.hash = ''
    else history.back()
  }

  useEffect(() => {
    restoreRef.current = document.activeElement as HTMLElement | null
    closeRef.current?.focus()
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        close()
        return
      }
      if (e.key !== 'Tab' || !backdropRef.current) return
      const items = Array.from(backdropRef.current.querySelectorAll<HTMLElement>(FOCUSABLE))
      const first = items[0]
      const last = items[items.length - 1]
      if (!first) return
      const active = document.activeElement
      if (e.shiftKey && (active === first || !backdropRef.current.contains(active))) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && (active === last || !backdropRef.current.contains(active))) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = prevOverflow
      restoreRef.current?.focus()
    }
  }, [])

  useEffect(() => {
    const onChange = () => setIsFullscreen(document.fullscreenElement === viewerRef.current)
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  useEffect(() => {
    let cancelled = false
    let thumbUrl: string | null = null
    let fullUrl: string | null = null
    const revoke = (u: string | null) => {
      if (u) URL.revokeObjectURL(u)
    }
    setState({ ...INITIAL, name: title || INITIAL.name })
    setZoom(1)

    async function run() {
      let reference: Record<string, unknown>
      if (sourceReference) {
        reference = sourceReference
      } else {
        try {
          reference = decodeShareToken(token || '')
        } catch (e) {
          if (!cancelled) {
            setState({ ...INITIAL, evidence: statusFromError(e), message: describeShareError(e), isError: true })
          }
          return
        }
      }
      const contractId = typeof reference.binding === 'string' ? reference.binding : undefined
      const fm = mediaClient()
      try {
        const thumb = await fm.thumbnail(reference, context, undefined)
        if (cancelled) return
        if (thumb) {
          thumbUrl = URL.createObjectURL(new Blob([thumb.bytes], { type: thumb.mime }))
          const ratio = thumb.width && thumb.height ? `${thumb.width} / ${thumb.height}` : null
          setState((s) => ({
            ...s,
            imageUrl: thumbUrl,
            ratio: s.ratio ?? ratio,
            preview: true,
            evidence: {
              phase: 'acknowledged',
              detail: 'Preview retrieved · verifying original',
              contractId,
            },
            message: 'Preview loaded · verifying the original from Freenet…',
          }))
        }
      } catch {
        // Preview is optional; the download below reports the real failure.
      }
      try {
        const out = await fm.download(reference, context, undefined)
        if (cancelled) return
        fullUrl = URL.createObjectURL(new Blob([out.bytes], { type: out.manifest.mime }))
        revoke(thumbUrl)
        thumbUrl = null
        const ext = out.manifest.mime === 'image/webp' ? 'webp' : out.manifest.mime === 'image/png' ? 'png' : 'jpg'
        setState({
          evidence: {
            phase: 'verified',
            detail: 'Client fetched and verified the expected content',
            contractId,
            contentHash: hex(out.manifest.fileHash),
            verifiedBytes: out.bytes.length,
            checkedAt: Date.now(),
          },
          message: '',
          isError: false,
          imageUrl: fullUrl,
          downloadUrl: fullUrl,
          downloadName: out.manifest.name || 'image.' + ext,
          name: out.manifest.name || 'Shared image',
          width: out.manifest.width || null,
          height: out.manifest.height || null,
          ratio: out.manifest.width && out.manifest.height
            ? `${out.manifest.width} / ${out.manifest.height}`
            : null,
          preview: false,
        })
      } catch (e) {
        if (!cancelled) {
          const evidence = statusFromError(e)
          setState((s) => ({
            ...s,
            evidence: { ...evidence, contractId: s.evidence.contractId ?? contractId },
            message: describeShareError(e),
            isError: true,
          }))
        }
      }
    }
    run()
    return () => {
      cancelled = true
      revoke(thumbUrl)
      revoke(fullUrl)
    }
  }, [token, sourceReference, context.conversationId, context.authorId, context.epoch, attempt])

  function changeZoom(delta: number) {
    setZoom((z) => Math.min(4, Math.max(0.5, Math.round((z + delta) * 10) / 10)))
  }

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await viewerRef.current?.requestFullscreen()
    } catch {
      // Fullscreen can be blocked by the browser; the viewer stays usable inline.
    }
  }

  const retry = (
    <button type="button" className="f-btn f-btn--primary" onClick={() => setAttempt((n) => n + 1)}>
      <ArrowsClockwise size={16} aria-hidden="true" />
      Retry
    </button>
  )
  const shareLink = providedShareLink ?? location.href.split('#')[0] + '#i=' + (token || '')
  const dims = state.width && state.height ? `${state.width} × ${state.height}` : ''
  const size = state.evidence.verifiedBytes !== undefined ? formatBytes(state.evidence.verifiedBytes) : ''

  return (
    <div ref={backdropRef} className="f-viewer-backdrop">
      <div
        ref={viewerRef}
        className="f-viewer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="viewer-title"
      >
        <div className="f-viewer-stage">
          {state.imageUrl ? (
            <img
              className="f-viewer-img"
              src={state.imageUrl}
              alt={state.name}
              style={{
                ...(state.ratio ? { aspectRatio: state.ratio } : {}),
                transform: `scale(${zoom})`,
              }}
            />
          ) : state.isError ? (
            <EmptyState
              icon={<ImageBroken size={24} aria-hidden="true" />}
              title="Could not display this image"
              description={state.message}
              action={retry}
            />
          ) : (
            <div
              className="f-viewer-img"
              role="status"
              aria-label="Loading image"
              style={{
                ...(state.ratio ? { aspectRatio: state.ratio } : {}),
                width: state.ratio ? 'min(100%, 720px)' : '100%',
                minHeight: state.ratio ? undefined : 240,
                background: 'var(--f-bg-elevated)',
              }}
            />
          )}
          <div className="f-viewer-toolbar f-zoom-controls">
            <IconButton label="Zoom out" onClick={() => changeZoom(-0.25)} disabled={zoom <= 0.5}>
              <MagnifyingGlassMinus size={20} aria-hidden="true" />
            </IconButton>
            <button
              type="button"
              className="f-btn f-btn--ghost"
              onClick={() => setZoom(1)}
              aria-label="Reset zoom to 100%"
              title="Reset zoom"
            >
              {Math.round(zoom * 100)}%
            </button>
            <IconButton label="Zoom in" onClick={() => changeZoom(0.25)} disabled={zoom >= 4}>
              <MagnifyingGlassPlus size={20} aria-hidden="true" />
            </IconButton>
            <IconButton
              label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              onClick={toggleFullscreen}
            >
              {isFullscreen ? <ArrowsIn size={20} aria-hidden="true" /> : <ArrowsOut size={20} aria-hidden="true" />}
            </IconButton>
          </div>
        </div>
        <aside className="f-viewer-side">
          <div className="f-row">
            <h2 id="viewer-title" className="f-section-title">{state.name}</h2>
            <button
              ref={closeRef}
              type="button"
              className="f-btn f-btn--icon f-btn--ghost"
              aria-label="Close viewer"
              title="Close viewer (Esc)"
              onClick={close}
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>
          <div className="f-col">
            <StatusBadge evidence={state.evidence} />
            {state.message && (
              <p className={state.isError ? 'f-error-text' : 'f-hint'} role="status" aria-live="polite">
                {state.message}
              </p>
            )}
            {state.isError && state.imageUrl && <div className="f-actions">{retry}</div>}
            {state.preview && <p className="f-hint">Preview only · original not yet verified</p>}
          </div>
          <div className="f-viewer-details">
            <p className="f-meta">
              {[dims, size].filter(Boolean).join(' · ') || 'Dimensions and size pending verification'}
            </p>
            {state.evidence.checkedAt !== undefined && (
              <p className="f-meta">
                Checked {new Date(state.evidence.checkedAt).toLocaleString()} · availability when checked only
              </p>
            )}
          </div>
          <div className="f-actions">
            {state.downloadUrl && (
              <a className="f-btn f-btn--primary" href={state.downloadUrl} download={state.downloadName}>
                <DownloadSimple size={16} aria-hidden="true" />
                Download original
              </a>
            )}
            <CopyButton value={shareLink} label="Copy link" copiedLabel="Copied link" className="f-btn--secondary" />
          </div>
          <p className="f-hint">Public link · anyone with this link can try to retrieve it while copies are reachable.</p>
          <p className="f-meta f-mono">{shareLink}</p>
          <ContractDetails evidence={state.evidence} />
        </aside>
      </div>
    </div>
  )
}
