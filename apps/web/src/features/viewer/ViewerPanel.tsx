import { useEffect, useState } from 'react'
import { FIMGUR_CONTEXT, decodeShareToken } from '@fimgur/core'
import { mediaClient, friendlyError } from '../media/client.ts'

type ViewState = {
  status: string
  error: boolean
  imageUrl: string | null
  downloadUrl: string | null
  downloadName: string
  meta: string
}

const EMPTY: ViewState = { status: 'Loading image…', error: false, imageUrl: null, downloadUrl: null, downloadName: 'image.webp', meta: '' }

export function ViewerPanel({ token }: { token: string }) {
  const [state, setState] = useState<ViewState>(EMPTY)

  useEffect(() => {
    let cancelled = false
    const urls: string[] = []
    setState(EMPTY)
    async function run() {
      let reference: Record<string, unknown>
      try {
        reference = decodeShareToken(token)
      } catch (e) {
        if (!cancelled) setState({ ...EMPTY, status: friendlyError(e), error: true })
        return
      }
      const fm = mediaClient()
      try {
        const thumb = await fm.thumbnail(reference, FIMGUR_CONTEXT, undefined)
        if (cancelled) return
        if (thumb) {
          const url = URL.createObjectURL(new Blob([thumb.bytes], { type: thumb.mime }))
          urls.push(url)
          setState((s) => ({ ...s, imageUrl: url }))
        }
      } catch {
        // Optional thumbnail; full download below reports real errors.
      }
      if (!cancelled) setState((s) => ({ ...s, status: 'Downloading and verifying image…' }))
      try {
        const out = await fm.download(reference, FIMGUR_CONTEXT, undefined)
        if (cancelled) return
        const url = URL.createObjectURL(new Blob([out.bytes], { type: out.manifest.mime }))
        urls.push(url)
        const ext = out.manifest.mime === 'image/webp' ? 'webp' : out.manifest.mime === 'image/png' ? 'png' : 'jpg'
        setState({
          status: '',
          error: false,
          imageUrl: url,
          downloadUrl: url,
          downloadName: out.manifest.name || 'image.' + ext,
          meta: [
            out.manifest.name,
            out.manifest.width && out.manifest.height ? `${out.manifest.width}×${out.manifest.height}` : null,
            `${(out.bytes.length / 1024).toFixed(1)} KiB`,
          ]
            .filter(Boolean)
            .join(' · '),
        })
      } catch (e) {
        if (!cancelled) setState((s) => ({ ...s, status: friendlyError(e), error: true }))
      }
    }
    run()
    return () => {
      cancelled = true
      for (const u of urls) URL.revokeObjectURL(u)
    }
  }, [token])

  return (
    <section className="card">
      <h2>Image</h2>
      {state.status && (
        <p className={'status' + (state.error ? ' error' : '')} role="status" aria-live="polite">
          {state.status}
        </p>
      )}
      {state.imageUrl && <img className="viewer-image" src={state.imageUrl} alt="Shared image" />}
      {state.meta && <p className="meta">{state.meta}</p>}
      {state.downloadUrl && (
        <div className="row">
          <a className="primary button" href={state.downloadUrl} download={state.downloadName}>
            Download
          </a>
        </div>
      )}
    </section>
  )
}
