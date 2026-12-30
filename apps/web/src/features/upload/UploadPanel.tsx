import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import {
  ArrowSquareOut,
  ArrowsClockwise,
  LinkSimple,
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

function UploadArt() {
  return (
    <svg
      className="f-dropzone-art"
      viewBox="0 0 128 96"
      aria-hidden="true"
      focusable="false"
    >
      <rect
        x="36"
        y="12"
        width="64"
        height="48"
        rx="7"
        transform="rotate(9 68 36)"
        fill="var(--f-bg-elevated)"
        stroke="var(--f-border)"
        strokeWidth="2"
      />
      <rect
        x="22"
        y="24"
        width="66"
        height="50"
        rx="7"
        transform="rotate(-6 55 49)"
        fill="var(--f-bg-surface)"
        stroke="var(--f-brand)"
        strokeWidth="2"
      />
      <circle cx="40" cy="40" r="5.5" fill="var(--f-brand)" />
      <path
        d="M31 62 L47 46 L58 57 L67 49 L80 61"
        fill="none"
        stroke="var(--f-brand)"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="99" cy="70" r="15" fill="var(--f-bg-surface)" stroke="var(--f-brand)" strokeWidth="2" />
      <path
        d="M99 63 v14 M92 70 h14"
        stroke="var(--f-brand)"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  )
}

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
  const [imgurUrl, setImgurUrl] = useState('')
  const [imgurError, setImgurError] = useState('')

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

  function submitImgurUrl(e: FormEvent) {
    e.preventDefault()
    const url = parseImgurImageUrl(imgurUrl)
    if (!url) {
      setImgurError('Enter a direct Imgur image link, like https://i.imgur.com/7MU7N0W.jpeg')
      return
    }
    setImgurError('')
    setImgurUrl('')
    void addImgurUrl(url)
  }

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
        <section className="f-card f-uploader" aria-label="Upload images">
          <div className="f-uploader-add">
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
              <UploadArt />
              <div className="f-dropzone-copy">
                <h2 className="f-dropzone-title">
                  {dragging ? 'Drop to add images' : 'Drop images here'}
                </h2>
                <p className="f-dropzone-sub">
                  {dragging ? 'Release to add them to the queue' : 'or paste an image from your clipboard'}
                </p>
              </div>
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
              <button
                type="button"
                className="f-btn f-btn--primary f-dropzone-cta"
                disabled={busy}
                onClick={() => inputRef.current?.click()}
              >
                <UploadSimple size={20} aria-hidden="true" />
                Choose images
              </button>
              <p className="f-dropzone-meta">
                PNG, JPEG, WebP or GIF · up to 20 MiB each
              </p>
            </div>

            <form className="f-imgur-form" onSubmit={submitImgurUrl} noValidate>
              <label className="f-label f-imgur-label" htmlFor="upload-imgur-url">
                <LinkSimple size={16} aria-hidden="true" />
                Or add from an Imgur link
              </label>
              <div className="f-imgur-row">
                <input
                  id="upload-imgur-url"
                  className="f-input"
                  type="url"
                  inputMode="url"
                  autoComplete="off"
                  placeholder="https://i.imgur.com/…"
                  value={imgurUrl}
                  aria-invalid={imgurError ? 'true' : undefined}
                  aria-describedby={imgurError ? 'upload-imgur-error' : undefined}
                  onChange={(e) => {
                    setImgurUrl(e.target.value)
                    if (imgurError) setImgurError('')
                  }}
                />
                <button
                  type="submit"
                  className="f-btn f-btn--secondary"
                  disabled={busy || !imgurUrl.trim()}
                >
                  Add link
                </button>
              </div>
              {imgurError && (
                <p className="f-field-error" id="upload-imgur-error" role="alert">
                  {imgurError}
                </p>
              )}
            </form>
          </div>

          <div className="f-uploader-details">
            <div className="f-card-head">
              <h2 className="f-section-title">Post details</h2>
              <p className="f-hint">Optional — applied to images you add after setting them.</p>
            </div>
            <form className="f-upload-form" aria-label="Post details" onSubmit={(e) => e.preventDefault()}>
              <label className="f-field">
                <span className="f-label">Title</span>
                <input
                  className="f-input"
                  type="text"
                  placeholder="Defaults to a generated ID"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </label>
              <label className="f-field">
                <span className="f-label">Tags</span>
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
              <details className="f-more f-upload-more">
                <summary>Description and content warning</summary>
                <div className="f-col">
                  <label className="f-field">
                    <span className="f-label">Description</span>
                    <textarea
                      className="f-textarea f-textarea--short"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                    />
                  </label>
                  <label className="f-field">
                    <span className="f-label">Content warning</span>
                    <input
                      className="f-input"
                      type="text"
                      placeholder="e.g. flashing lights"
                      value={contentWarning}
                      onChange={(e) => setContentWarning(e.target.value)}
                    />
                  </label>
                </div>
              </details>
            </form>
            <ul className="f-upload-facts">
              <li>Re-encoded without EXIF/GPS metadata.</li>
              <li>Public and immutable once published.</li>
            </ul>
          </div>
        </section>

        <p className="f-hint f-upload-status" role="status" aria-live="polite">
          {status}
        </p>

        {items.length > 0 && (
          <section className="f-card f-queue-card" aria-label="Upload queue">
            <div className="f-queue-bar">
              <h2 className="f-section-title f-section-title--sm">
                {busy
                  ? 'Publishing…'
                  : `${items.length} image${items.length > 1 ? 's' : ''}`}
              </h2>
              {busy && <span className="f-meta">Keeps running while you browse</span>}
            </div>
            <div className="f-queue">
              {items.map((item) => {
                const measured = item.progress
                const pct = measured
                  ? Math.min(100, Math.round((measured.doneBytes / measured.totalBytes) * 100))
                  : null
                const showProgress =
                  item.runState === 'running' &&
                  (item.evidence.phase === 'publishing' || item.evidence.phase === 'acknowledged')
                return (
                  <div key={item.id} className="f-queue-item" data-state={item.runState}>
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
          </section>
        )}

        {share && (
          <section className="f-card f-share-card" aria-labelledby="share-title">
            <div className="f-share-head">
              <div className="f-card-head">
                <h2 id="share-title" className="f-section-title">Share post</h2>
                <p className="f-hint">
                  Signed post on Freenet · the image lives in immutable FreeMedia objects bound to
                  your identity. Published after the node acknowledges the writes.
                </p>
              </div>
              <StatusBadge evidence={share.evidence} />
            </div>
            <div className="f-share">
              <img className="f-share-preview" src={share.result.previewUrl} alt={share.result.name} />
              <div className="f-col">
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
                    variant="primary"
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
                <p className="f-meta">
                  {share.result.width}×{share.result.height} · uploaded in{' '}
                  {formatDuration(share.result.elapsedMs)}
                </p>
                <ContractDetails evidence={share.evidence} />
              </div>
            </div>
          </section>
        )}

        <details className="f-upload-help">
          <summary>How uploads work</summary>
          <ul className="f-upload-help-list">
            <li>Uploads keep running while you browse, with progress in the header.</li>
            <li>Retry resumes the same upload from where the node last acknowledged it.</li>
            <li>
              Removing an item only clears it from this queue. Published images cannot be deleted
              from Freenet, and publication does not guarantee permanent retention.
            </li>
          </ul>
        </details>
      </div>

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
