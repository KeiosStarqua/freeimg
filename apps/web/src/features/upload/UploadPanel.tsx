import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowSquareOut, ArrowsClockwise, ImageSquare, UploadSimple, X } from '@phosphor-icons/react'
import { uploadPublicImage } from '@fimgur/core'
import { mediaClient } from '../media/client.ts'
import { prepareBrowserImage } from '../media/image.ts'
import {
  describeShareError,
  formatBytes,
  statusFromError,
  statusLabel,
  type NetworkEvidence,
  type NetworkPhase,
} from '../network/status.ts'
import {
  ContractDetails,
  CopyButton,
  IconButton,
  StatusBadge,
  Toast,
} from '../ui/components.tsx'

export type UploadResult = {
  token: string
  link: string
  previewUrl: string
  name: string
  width: number
  height: number
}

type RunState = 'pending' | 'running' | 'done' | 'failed'

type QueueItem = {
  id: string
  file: File
  thumbUrl: string
  runState: RunState
  evidence: NetworkEvidence
  progress: { doneBytes: number; totalBytes: number } | null
  error: string
  result: UploadResult | null
}

type Notice = { message: string; tone: 'success' | 'error' | 'info' }

const ACCEPT = 'image/png,image/jpeg,image/webp,image/gif'
const MAX_BYTES = 20 * 1024 * 1024
const SUPPORTED = /^image\/(png|jpeg|webp|gif)$/

function evidenceFor(phase: NetworkPhase, detail?: string, extra?: Partial<NetworkEvidence>): NetworkEvidence {
  return { phase, ...(detail ? { detail } : {}), ...extra }
}

let nextId = 0

export function UploadPanel({ onUploaded }: { onUploaded: (r: UploadResult) => void }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const itemsRef = useRef<QueueItem[]>([])
  const busyRef = useRef(false)
  const [items, setItems] = useState<QueueItem[]>([])
  const [busy, setBusy] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [status, setStatus] = useState('')
  const [notice, setNotice] = useState<Notice | null>(null)
  const [share, setShare] = useState<{ result: UploadResult; evidence: NetworkEvidence } | null>(null)

  const commit = useCallback((next: QueueItem[]) => {
    itemsRef.current = next
    setItems(next)
  }, [])

  const patch = useCallback(
    (id: string, changes: Partial<QueueItem>) => {
      commit(itemsRef.current.map((item) => (item.id === id ? { ...item, ...changes } : item)))
    },
    [commit],
  )

  useEffect(
    () => () => {
      for (const item of itemsRef.current) {
        URL.revokeObjectURL(item.thumbUrl)
        if (item.result) URL.revokeObjectURL(item.result.previewUrl)
      }
    },
    [],
  )

  const showShare = useCallback((result: UploadResult, evidence: NetworkEvidence) => {
    setShare({ result, evidence })
  }, [])

  async function processOne(id: string) {
    const item = itemsRef.current.find((x) => x.id === id)
    if (!item) return
    let verifiedBytes: number | undefined
    patch(id, {
      runState: 'running',
      evidence: evidenceFor('local', 'Preparing image locally · EXIF/GPS stripped'),
      progress: null,
      error: '',
    })
    setStatus(`${statusLabel('local')} · ${item.file.name}`)
    try {
      const image = await prepareBrowserImage(item.file)
      patch(id, { evidence: evidenceFor('publishing', statusLabel('publishing')), progress: null })
      setStatus(`${statusLabel('publishing')} · ${image.name}`)
      const out = await uploadPublicImage(mediaClient(), image, {
        onProgress: (e: any) => {
          const phase = String(e?.phase || '')
          const done = Number(e?.doneBytes)
          const total = Number(e?.totalBytes)
          const measured =
            Number.isFinite(done) && Number.isFinite(total) && total > 0
              ? { doneBytes: done, totalBytes: total }
              : null
          if (phase === 'SHARDS_PUT') {
            if (measured) verifiedBytes = measured.totalBytes
            patch(id, { evidence: evidenceFor('publishing', statusLabel('publishing')), progress: measured })
            setStatus(`${statusLabel('publishing')} · ${image.name}`)
          } else if (phase === 'VERIFYING' || phase === 'COMMIT_PENDING' || phase === 'COMMITTED') {
            patch(id, {
              evidence: evidenceFor('acknowledged', statusLabel('acknowledged')),
              progress: null,
            })
            setStatus(`${statusLabel('acknowledged')} · ${image.name}`)
          }
        },
      })
      const evidence = evidenceFor('verified', statusLabel('verified'), {
        ...(verifiedBytes !== undefined ? { verifiedBytes } : {}),
        checkedAt: Date.now(),
      })
      const result: UploadResult = {
        token: out.shareToken,
        link: location.href.split('#')[0] + '#i=' + out.shareToken,
        previewUrl: URL.createObjectURL(new Blob([image.bytes], { type: image.mime })),
        name: image.name,
        width: image.width,
        height: image.height,
      }
      patch(id, {
        runState: 'done',
        evidence,
        progress: null,
        result,
      })
      showShare(result, evidence)
      onUploaded(result)
      setStatus('Uploaded and verified. Share the link above.')
      setNotice({ message: `${result.name} uploaded and verified.`, tone: 'success' })
    } catch (e) {
      const message = describeShareError(e)
      patch(id, {
        runState: 'failed',
        evidence: statusFromError(e),
        progress: null,
        error: message,
      })
      setStatus(`Upload failed: ${message}`)
      setNotice({ message, tone: 'error' })
    }
  }

  async function runQueue() {
    if (busyRef.current) return
    busyRef.current = true
    setBusy(true)
    try {
      while (true) {
        const item = itemsRef.current.find((x) => x.runState === 'pending')
        if (!item) break
        await processOne(item.id)
      }
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }

  const addFiles = useCallback(
    (files: File[]) => {
      if (busyRef.current) return
      const accepted: QueueItem[] = []
      const rejected: string[] = []
      for (const file of files) {
        if (!SUPPORTED.test(String(file.type || '').toLowerCase())) {
          rejected.push(`${file.name}: unsupported format`)
        } else if (file.size > MAX_BYTES) {
          rejected.push(`${file.name}: ${formatBytes(file.size)} exceeds the 20 MiB limit`)
        } else {
          accepted.push({
            id: 'u' + ++nextId,
            file,
            thumbUrl: URL.createObjectURL(file),
            runState: 'pending',
            evidence: evidenceFor('local', statusLabel('local')),
            progress: null,
            error: '',
            result: null,
          })
        }
      }
      if (accepted.length) commit([...itemsRef.current, ...accepted])
      if (rejected.length) {
        const message = rejected.join('; ')
        setStatus(message)
        setNotice({ message, tone: 'error' })
      } else if (accepted.length) {
        setStatus(`${accepted.length} image${accepted.length > 1 ? 's' : ''} ready to upload.`)
      }
      if (accepted.length) void runQueue()
    },
    [commit],
  )

  function removeItem(id: string) {
    const item = itemsRef.current.find((x) => x.id === id)
    if (!item || item.runState === 'running') return
    URL.revokeObjectURL(item.thumbUrl)
    if (item.result) URL.revokeObjectURL(item.result.previewUrl)
    commit(itemsRef.current.filter((x) => x.id !== id))
    if (share?.result.token && item.result?.token === share.result.token) {
      setShare(null)
    }
  }

  function retryItem(id: string) {
    if (busyRef.current) return
    patch(id, {
      runState: 'pending',
      evidence: evidenceFor('local', statusLabel('local')),
      progress: null,
      error: '',
    })
    void runQueue()
  }

  useEffect(() => {
    function onPaste(e: ClipboardEvent) {
      const files = Array.from(e.clipboardData?.items || [])
        .filter((it) => it.kind === 'file' && SUPPORTED.test(String(it.type).toLowerCase()))
        .map((it) => it.getAsFile())
        .filter((f): f is File => Boolean(f))
      if (!files.length) return
      e.preventDefault()
      addFiles(files)
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [addFiles])

  function confirmCopy() {
    setNotice({ message: 'Share link copied.', tone: 'success' })
  }

  return (
    <>
      <section className="f-section f-section--plain" aria-labelledby="upload-title">
        <h2 id="upload-title" className="f-section-title">Upload</h2>
        <div
          className={'f-dropzone' + (dragging ? ' f-dropzone--active' : '')}
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false)
          }}
          onDrop={(e) => {
            e.preventDefault()
            setDragging(false)
            const files = Array.from(e.dataTransfer.files || [])
            if (files.length) addFiles(files)
          }}
        >
          <span className="f-dropzone-icon" aria-hidden="true"><ImageSquare size={24} /></span>
          <p className="f-dropzone-title">Drop images here or paste from clipboard</p>
          <p className="f-dropzone-sub">
            PNG, JPEG, WebP or GIF · up to 20 MiB each · re-encoded to WebP (EXIF/GPS removed).
            Public and immutable once published.
          </p>
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPT}
            multiple
            hidden
            aria-label="Choose images to upload"
            onChange={(e) => {
              const files = Array.from(e.target.files || [])
              e.target.value = ''
              if (files.length) addFiles(files)
            }}
          />
          <div className="f-actions">
            <button
              type="button"
              className="f-btn f-btn--primary"
              disabled={busy}
              onClick={() => inputRef.current?.click()}
            >
              <UploadSimple size={20} aria-hidden="true" />
              Choose images
            </button>
          </div>
        </div>

        {items.length > 0 && (
          <div className="f-queue" aria-label="Upload queue">
            {items.map((item) => {
              const measured = item.progress
              const pct = measured ? Math.min(100, Math.round((measured.doneBytes / measured.totalBytes) * 100)) : null
              const showProgress =
                item.runState === 'running' &&
                (item.evidence.phase === 'publishing' || item.evidence.phase === 'acknowledged')
              return (
                <div key={item.id} className="f-queue-item">
                  <img className="f-queue-thumb" src={item.thumbUrl} alt="" />
                  <div className="f-queue-info">
                    <div className="f-queue-head">
                      <span className="f-queue-name" title={item.file.name}>{item.file.name}</span>
                      <span className="f-meta">{formatBytes(item.file.size)}</span>
                      <StatusBadge evidence={item.evidence} />
                    </div>
                    {showProgress && (
                      <div
                        className={'f-progress' + (measured ? '' : ' f-progress--indeterminate')}
                        role="progressbar"
                        aria-label={`Upload progress for ${item.file.name}`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        {...(pct === null ? {} : { 'aria-valuenow': pct })}
                      >
                        <div className="f-progress-bar" style={pct === null ? undefined : { width: pct + '%' }} />
                      </div>
                    )}
                    {item.error && <p className="f-error-text">{item.error}</p>}
                    {item.result && (
                      <p className="f-meta">
                        {item.result.width}×{item.result.height} ·{' '}
                        <a href={'#i=' + item.result.token}>Open image page</a>
                      </p>
                    )}
                  </div>
                  <div className="f-actions">
                    {item.runState === 'failed' && (
                      <IconButton
                        label={`Retry upload for ${item.file.name}`}
                        disabled={busy}
                        onClick={() => retryItem(item.id)}
                      >
                        <ArrowsClockwise size={20} aria-hidden="true" />
                      </IconButton>
                    )}
                    {item.runState === 'done' && item.result && (
                      <button
                        type="button"
                        className="f-btn f-btn--secondary"
                        onClick={() => showShare(item.result!, item.evidence)}
                      >
                        Share
                      </button>
                    )}
                    <IconButton
                      label={`Remove ${item.file.name} from queue`}
                      className="f-btn--danger"
                      disabled={item.runState === 'running'}
                      onClick={() => removeItem(item.id)}
                    >
                      <X size={20} aria-hidden="true" />
                    </IconButton>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        <p className="f-hint" role="status" aria-live="polite">{status}</p>
        <p className="f-hint">
          Retry resumes the same upload where the node acknowledged it. Removing an item only clears it from this queue —
          published images cannot be deleted from Freenet, and publication does not guarantee permanent retention.
        </p>
      </section>

      {share && (
        <section className="f-card" aria-labelledby="share-title">
          <h2 id="share-title" className="f-section-title">Share image</h2>
          <div className="f-share">
            <img className="f-share-preview" src={share.result.previewUrl} alt={share.result.name} />
            <div className="f-col">
              <div className="f-row">
                <StatusBadge evidence={share.evidence} />
                <span className="f-meta">{share.result.width}×{share.result.height}</span>
              </div>
              <label className="f-field">
                <span className="f-label">Share link</span>
                <input
                  className="f-input f-share-url"
                  type="text"
                  readOnly
                  value={share.result.link}
                  aria-label="Canonical share link"
                  onFocus={(e) => e.target.select()}
                />
              </label>
              <div className="f-share-actions">
                <CopyButton value={share.result.link} label="Copy link" onCopied={confirmCopy} />
                <a className="f-btn f-btn--secondary" href={'#i=' + share.result.token}>
                  <ArrowSquareOut size={20} aria-hidden="true" />
                  Open image page
                </a>
              </div>
              <p className="f-hint">Public · anyone with this link can view it. Unlisted by index; the link is not private.</p>
              <ContractDetails evidence={share.evidence} />
            </div>
          </div>
        </section>
      )}

      {notice && <Toast message={notice.message} tone={notice.tone} onDismiss={() => setNotice(null)} />}
    </>
  )
}
