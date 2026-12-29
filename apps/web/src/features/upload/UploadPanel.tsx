import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ArrowSquareOut,
  ArrowsClockwise,
  ImageSquare,
  UploadSimple,
  X,
} from '@phosphor-icons/react'
import { postRef, socialMediaContext, uploadPublicImage } from '@fimgur/core'
import { mediaClient } from '../media/client.ts'
import { prepareBrowserImage } from '../media/image.ts'
import { useSession } from '../social/session.tsx'
import { publishSocialPost } from '../social/store.ts'
import { friendlySocialError } from '../social/transport.ts'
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
  postId?: string
  authorId?: string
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
  const session = useSession()
  const inputRef = useRef<HTMLInputElement>(null)
  const itemsRef = useRef<QueueItem[]>([])
  const busyRef = useRef(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [tagsText, setTagsText] = useState('')
  const [visibility, setVisibility] = useState<'public' | 'unlisted'>('public')
  const [contentWarning, setContentWarning] = useState('')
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
      patch(id, { evidence: evidenceFor('publishing'), progress: null })
      setStatus(`${statusLabel('publishing')} · ${image.name}`)
      const key = session.key
      if (!key) throw Error('Unlock or create an identity before publishing a post.')
      const out = await uploadPublicImage(mediaClient(), image, {
        context: socialMediaContext(key.publicKeyHex),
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
            patch(id, { evidence: evidenceFor('publishing'), progress: measured })
            setStatus(`${statusLabel('publishing')} · ${image.name}`)
          } else if (phase === 'VERIFYING' || phase === 'COMMIT_PENDING' || phase === 'COMMITTED') {
            patch(id, {
              evidence: evidenceFor('acknowledged'),
              progress: null,
            })
            setStatus(`${statusLabel('acknowledged')} · ${image.name}`)
          }
        },
      })
      const postTitle = title.trim() || image.name.replace(/\.webp$/i, '') || 'Untitled'
      const tags = [...new Set(tagsText.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean))]
      patch(id, { evidence: evidenceFor('acknowledged', 'Publishing signed post contract'), progress: null })
      setStatus(`Publishing post · ${postTitle}`)
      const published = await publishSocialPost(key, {
        title: postTitle,
        description: description.trim(),
        tags,
        items: [
          {
            reference: out.reference,
            kind: 'image',
            width: image.width,
            height: image.height,
            altText: postTitle,
          },
        ],
        visibility,
        ...(contentWarning.trim() ? { contentWarning: contentWarning.trim() } : {}),
      })
      const evidence = evidenceFor('verified', 'Client fetched and verified the expected content', {
        ...(verifiedBytes !== undefined ? { verifiedBytes } : {}),
        checkedAt: Date.now(),
      })
      const result: UploadResult = {
        token: out.shareToken,
        link: location.href.split('#')[0] + '#/p/' + postRef(key.publicKeyHex, published.postId),
        previewUrl: URL.createObjectURL(new Blob([image.bytes], { type: image.mime })),
        name: image.name,
        width: image.width,
        height: image.height,
        postId: published.postId,
        authorId: key.publicKeyHex,
      }
      patch(id, {
        runState: 'done',
        evidence,
        progress: null,
        result,
      })
      showShare(result, evidence)
      onUploaded(result)
      setStatus('Uploaded, verified and published as a social post.')
      setNotice({ message: `${result.name} uploaded and published as a post.`, tone: 'success' })
    } catch (e) {
      const message = e instanceof Error && !(e as any).code ? friendlySocialError(e) : describeShareError(e)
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
      if (!session.key) {
        setNotice({ message: 'Preparing your identity — try again in a moment.', tone: 'error' })
        return
      }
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
            evidence: evidenceFor('local'),
            progress: null,
            error: '',
            result: null,
          })
        }
      }
      if (accepted.length) {
        commit([...itemsRef.current, ...accepted])
        setStatus(
          `Uploading ${accepted.length} image${accepted.length > 1 ? 's' : ''}…`,
        )
        void runQueue()
      }
      if (rejected.length) {
        const message = rejected.join('; ')
        setStatus(message)
        setNotice({ message, tone: 'error' })
      }
    },
    [commit, session.key, title, description, tagsText, visibility, contentWarning],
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
      evidence: evidenceFor('local'),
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
      <div className="f-upload-layout">
        <section className="f-card f-upload-main" aria-label="Upload images">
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
            <span className="f-dropzone-icon" aria-hidden="true">
              <ImageSquare size={26} />
            </span>
            <p className="f-dropzone-title">Drop images here, paste, or choose files</p>
            <p className="f-dropzone-sub">
              PNG, JPEG, WebP or GIF · up to 20 MiB each · re-encoded to WebP with EXIF/GPS removed.
              Images are public and immutable once published.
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
              <div className="f-queue-bar">
                <h2 className="f-section-title f-section-title--sm">
                  {busy
                    ? 'Publishing…'
                    : `${items.length} image${items.length > 1 ? 's' : ''}`}
                </h2>
              </div>
              {items.map((item) => {
                const measured = item.progress
                const pct = measured
                  ? Math.min(100, Math.round((measured.doneBytes / measured.totalBytes) * 100))
                  : null
                const showProgress =
                  item.runState === 'running' &&
                  (item.evidence.phase === 'publishing' || item.evidence.phase === 'acknowledged')
                return (
                  <div key={item.id} className="f-queue-item">
                    <img className="f-queue-thumb" src={item.thumbUrl} alt="" />
                    <div className="f-queue-info">
                      <div className="f-queue-head">
                        <span className="f-queue-name" title={item.file.name}>
                          {item.file.name}
                        </span>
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
                          <div
                            className="f-progress-bar"
                            style={pct === null ? undefined : { width: pct + '%' }}
                          />
                        </div>
                      )}
                      {item.error && (
                        <p className="f-error-text" role="alert">
                          {item.error}
                        </p>
                      )}
                      {item.result && (
                        <p className="f-meta">
                          {item.result.width}×{item.result.height} ·{' '}
                          <a
                            href={
                              item.result.authorId && item.result.postId
                                ? '#/p/' + postRef(item.result.authorId, item.result.postId)
                                : '#i=' + item.result.token
                            }
                          >
                            {item.result.postId ? 'Open post' : 'Open image page'}
                          </a>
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
                          className="f-btn f-btn--secondary f-btn--sm"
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

          <p className="f-hint" role="status" aria-live="polite">
            {status}
          </p>
          <p className="f-hint">
            Retry resumes the same upload where the node acknowledged it. Removing an item only clears
            it from this queue — published images cannot be deleted from Freenet, and publication does
            not guarantee permanent retention.
          </p>
        </section>

        <details className="f-card f-upload-options">
          <summary className="f-upload-options-summary">Post options (optional)</summary>
          <form className="f-col" aria-label="Post details" onSubmit={(e) => e.preventDefault()}>
            <label className="f-field">
              <span className="f-label">Title</span>
              <input
                className="f-input"
                type="text"
                placeholder="Defaults to the file name"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </label>
            <label className="f-field">
              <span className="f-label">Description (optional)</span>
              <textarea
                className="f-textarea"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </label>
            <label className="f-field">
              <span className="f-label">Tags (comma separated, optional)</span>
              <input
                className="f-input"
                type="text"
                placeholder="nature, travel"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
              />
            </label>
            <fieldset className="f-field f-fieldset">
              <legend className="f-label">Visibility</legend>
              <div className="f-choice-grid">
                <label className={'f-choice' + (visibility === 'public' ? ' f-choice--selected' : '')}>
                  <input
                    type="radio"
                    name="post-visibility"
                    checked={visibility === 'public'}
                    onChange={() => setVisibility('public')}
                  />
                  <span>
                    <strong>Public</strong>
                    <span className="f-choice-desc">Listed in discovery indexes</span>
                  </span>
                </label>
                <label className={'f-choice' + (visibility === 'unlisted' ? ' f-choice--selected' : '')}>
                  <input
                    type="radio"
                    name="post-visibility"
                    checked={visibility === 'unlisted'}
                    onChange={() => setVisibility('unlisted')}
                  />
                  <span>
                    <strong>Unlisted</strong>
                    <span className="f-choice-desc">Link only · not in discovery</span>
                  </span>
                </label>
              </div>
            </fieldset>
            <label className="f-field">
              <span className="f-label">Content warning (optional)</span>
              <input
                className="f-input"
                type="text"
                value={contentWarning}
                onChange={(e) => setContentWarning(e.target.value)}
              />
            </label>
          </form>
        </details>
      </div>

      {share && (
        <section className="f-card f-share-card" aria-labelledby="share-title">
          <div className="f-card-head">
            <h2 id="share-title" className="f-section-title">Share post</h2>
            <p className="f-hint">
              Signed post on Freenet · the image lives in immutable FreeMedia objects bound to your
              identity. Availability reflects the last check.
            </p>
          </div>
          <div className="f-share">
            <img className="f-share-preview" src={share.result.previewUrl} alt={share.result.name} />
            <div className="f-col">
              <div className="f-row">
                <StatusBadge evidence={share.evidence} />
                <span className="f-meta">
                  {share.result.width}×{share.result.height}
                </span>
              </div>
              <label className="f-field">
                <span className="f-label">Post link</span>
                <input
                  className="f-input f-share-url"
                  type="text"
                  readOnly
                  value={share.result.link}
                  aria-label="Canonical post link"
                  onFocus={(e) => e.target.select()}
                />
              </label>
              <div className="f-share-actions">
                <CopyButton
                  value={share.result.link}
                  label="Copy post link"
                  copiedLabel="Copied link"
                  onCopied={confirmCopy}
                />
                <a
                  className="f-btn f-btn--secondary"
                  href={
                    '#/p/' + (share.result.authorId ?? '') + ':' + (share.result.postId ?? '')
                  }
                >
                  <ArrowSquareOut size={18} aria-hidden="true" />
                  Open post
                </a>
              </div>
              <ContractDetails evidence={share.evidence} />
            </div>
          </div>
        </section>
      )}

      {notice && <Toast message={notice.message} tone={notice.tone} onDismiss={() => setNotice(null)} />}
    </>
  )
}
