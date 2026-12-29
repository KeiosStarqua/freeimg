import { useRef, useState } from 'react'
import { uploadPublicImage } from '@fimgur/core'
import { mediaClient, friendlyError } from '../media/client.ts'
import { prepareBrowserImage } from '../media/image.ts'

export type UploadResult = {
  token: string
  link: string
  previewUrl: string
  name: string
  width: number
  height: number
}

export function UploadPanel({ onUploaded }: { onUploaded: (r: UploadResult) => void }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState(false)
  const [progress, setProgress] = useState<number | null>(null)
  const [result, setResult] = useState<UploadResult | null>(null)
  const [copied, setCopied] = useState(false)

  function say(text: string, isError = false) {
    setStatus(text)
    setError(isError)
  }

  async function upload() {
    if (busy) return
    const file = inputRef.current?.files?.[0]
    if (!file) return say('Choose an image first.', true)
    setBusy(true)
    setResult(null)
    setProgress(0)
    say('Optimizing image…')
    try {
      const image = await prepareBrowserImage(file)
      say('Uploading to Freenet…')
      const out = await uploadPublicImage(mediaClient(), image, {
        onProgress: (e: any) => {
          if (e?.totalBytes) setProgress(Math.min(100, Math.round((e.doneBytes / e.totalBytes) * 100)))
          if (e?.phase === 'VERIFYING') say('Verifying stored objects…')
        },
      })
      setProgress(100)
      const base = location.href.split('#')[0]
      const r: UploadResult = {
        token: out.shareToken,
        link: base + '#i=' + out.shareToken,
        previewUrl: URL.createObjectURL(new Blob([image.bytes], { type: image.mime })),
        name: image.name,
        width: image.width,
        height: image.height,
      }
      setResult(r)
      onUploaded(r)
      say('Uploaded and verified. Share the link above.')
    } catch (e) {
      say(friendlyError(e), true)
    } finally {
      setBusy(false)
      setProgress(null)
    }
  }

  async function copy() {
    if (!result) return
    try {
      await navigator.clipboard.writeText(result.link)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      say('Select the link and copy it manually.', true)
    }
  }

  return (
    <>
      <section className="card">
        <h2>Upload</h2>
        <p className="hint">
          Raster images are re-encoded to WebP (EXIF/GPS removed), max 20 MiB. Public and immutable once uploaded.
        </p>
        <div className="row">
          <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" aria-label="Choose image" />
          <button type="button" className="primary" disabled={busy} onClick={upload}>
            Upload image
          </button>
        </div>
        {progress !== null && <progress className="progress" max={100} value={progress} />}
        <p className={'status' + (error ? ' error' : '')} role="status" aria-live="polite">
          {status}
        </p>
      </section>
      {result && (
        <section className="result">
          <img className="preview" src={result.previewUrl} alt={result.name} />
          <label className="field">
            Share link
            <input type="text" readOnly value={result.link} aria-label="Share link" onFocus={(e) => e.target.select()} />
          </label>
          <div className="row">
            <button type="button" onClick={copy}>
              {copied ? 'Copied' : 'Copy link'}
            </button>
            <a className="link" href={'#i=' + result.token}>
              Open image page
            </a>
          </div>
        </section>
      )}
    </>
  )
}
