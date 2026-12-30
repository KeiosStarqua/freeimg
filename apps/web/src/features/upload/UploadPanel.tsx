import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ArrowSquareOut,
  ArrowsClockwise,
  ImageSquare,
  UploadSimple,
  X,
} from '@phosphor-icons/react'
import { postRef } from '@freeimg/core'
import { formatBytes, formatDuration } from '../network/status.ts'
import {
  ContractDetails,
  CopyButton,
  IconButton,
  StatusBadge,
  Toast,
} from '../ui/components.tsx'
import { ACCEPT, SUPPORTED, useUpload } from './upload-manager.tsx'
import { fetchImgurImage, parseImgurImageUrl } from './imgur.ts'

export function UploadPanel() {
  const {
    items,
    busy,
    status,
    notice,
    share,
    addFiles: enqueueFiles,
    removeItem,
    retryItem,
    showShare,
    setNotice,
  } = useUpload()
  const inputRef = useRef<HTMLInputElement>(null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [tagsText, setTagsText] = useState('')
  const [visibility, setVisibility] = useState<'public' | 'unlisted'>('public')
  const [contentWarning, setContentWarning] = useState('')
  const [dragging, setDragging] = useState(false)

  const addFiles = useCallback(
    (files: File[]) => {
      enqueueFiles(files, { title, description, tagsText, visibility, contentWarning })
    },
    [enqueueFiles, title, description, tagsText, visibility, contentWarning],
  )

  const addImgurUrl = useCallback(
    async (url: string) => {
      setNotice({ message: 'Fetching image from Imgur…', tone: 'info' })
      try {
        const file = await fetchImgurImage(url)
        setNotice(null)
        addFiles([file])
      } catch (e) {
        setNotice({
          message: e instanceof Error ? e.message : 'Could not fetch the Imgur image',
          tone: 'error',
        })
      }
    },
    [addFiles, setNotice],
  )

  useEffect(() => {
    function onPaste(e: ClipboardEvent) {
      const files = Array.from(e.clipboardData?.items || [])
        .filter((it) => it.kind === 'file' && SUPPORTED.test(String(it.type).toLowerCase()))
        .map((it) => it.getAsFile())
        .filter((f): f is File => Boolean(f))
      if (files.length) {
        e.preventDefault()
        addFiles(files)
        return
      }
      if (e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable]'))
        return
      const url = parseImgurImageUrl(e.clipboardData?.getData('text/plain') || '')
      if (!url) return
      e.preventDefault()
      void addImgurUrl(url)
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [addFiles, addImgurUrl])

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
            <p className="f-dropzone-title">Drop images here, paste files or an Imgur URL, or choose files</p>
            <p className="f-dropzone-sub">
              PNG, JPEG, WebP or GIF · up to 20 MiB each · re-encoded to WebP or JPEG with EXIF/GPS removed.
              Paste a direct Imgur image URL like https://i.imgur.com/7MU7N0W.jpeg to upload from Imgur.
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
                          {formatDuration(item.result.elapsedMs)} ·{' '}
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
            Uploads keep running while you browse other pages. Retry resumes the same upload where
            the node acknowledged it. Removing an item only clears it from this queue — published
            images cannot be deleted from Freenet, and publication does not guarantee permanent
            retention.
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
                placeholder="Defaults to a generated Imgur-style ID"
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
              identity. Published after the node acknowledges the writes.
            </p>
          </div>
          <div className="f-share">
            <img className="f-share-preview" src={share.result.previewUrl} alt={share.result.name} />
            <div className="f-col">
              <div className="f-row">
                <StatusBadge evidence={share.evidence} />
                <span className="f-meta">
                  {share.result.width}×{share.result.height} ·{' '}
                  {formatDuration(share.result.elapsedMs)}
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

/** Compact header progress for uploads that continue while browsing other pages. */
export function UploadChip() {
  const { items, busy } = useUpload()
  if (!busy) return null
  const active = items.find((item) => item.runState === 'running')
  const pending = items.filter((item) => item.runState === 'pending' || item.runState === 'running').length
  const measured = active?.progress
  const pct = measured
    ? Math.min(100, Math.round((measured.doneBytes / measured.totalBytes) * 100))
    : null
  const label = active
    ? `Uploading ${active.file.name}${pct === null ? '' : ` · ${pct}%`}`
    : `Uploading ${pending} image${pending === 1 ? '' : 's'}`
  return (
    <a className="f-upload-chip" href="#upload" aria-label={label} title={label}>
      <UploadSimple size={18} aria-hidden="true" />
      <span
        className={'f-progress f-upload-chip-progress' + (pct === null ? ' f-progress--indeterminate' : '')}
        aria-hidden="true"
      >
        <span className="f-progress-bar" style={pct === null ? undefined : { width: pct + '%' }} />
      </span>
      <span className="f-upload-chip-label" aria-hidden="true">
        {pct === null ? `${pending}` : `${pct}%`}
      </span>
    </a>
  )
}
