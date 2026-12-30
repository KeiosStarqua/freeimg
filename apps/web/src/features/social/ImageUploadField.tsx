import { useEffect, useId, useRef, useState } from 'react'
import { UploadSimple } from '@phosphor-icons/react'
import { MediaImage } from './components.tsx'
import { uploadIdentityAvatar, uploadIdentityBanner, type IdentityImageKind } from './avatar.ts'
import { friendlyError } from '../media/client.ts'

export interface ImageUploadFieldProps {
  ownerId: string
  kind: IdentityImageKind
  label: string
  value?: Record<string, unknown> | null
  description?: string
  disabled?: boolean
  className?: string
  onUploaded(reference: Record<string, unknown>): void | Promise<void>
  onError?(message: string): void
  onRemove?: () => void
}

export function ImageUploadField({
  ownerId,
  kind,
  label,
  value,
  description,
  disabled,
  className,
  onUploaded,
  onError,
  onRemove,
}: ImageUploadFieldProps) {
  const id = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const previewRef = useRef<string | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [info, setInfo] = useState('')
  const [error, setError] = useState('')

  useEffect(
    () => () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current)
      previewRef.current = null
    },
    [],
  )

  function clearPreview() {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current)
    previewRef.current = null
    setPreview(null)
    setInfo('')
  }

  async function choose(file: File | undefined) {
    if (!file) return
    setBusy(true)
    setError('')
    setInfo('')
    try {
      const result =
        kind === 'avatar'
          ? await uploadIdentityAvatar(ownerId, file)
          : await uploadIdentityBanner(ownerId, file)
      if (previewRef.current) URL.revokeObjectURL(previewRef.current)
      previewRef.current = result.previewUrl
      setPreview(result.previewUrl)
      setInfo(`${result.width}×${result.height} · ${Math.max(1, Math.round(result.bytes / 1024))} KB`)
      await onUploaded(result.reference)
    } catch (e) {
      const message = friendlyError(e)
      setError(message)
      onError?.(message)
    } finally {
      setBusy(false)
    }
  }

  function remove() {
    clearPreview()
    setError('')
    onRemove?.()
  }

  const off = !!disabled || busy
  const noun = kind === 'avatar' ? 'avatar' : 'banner'
  return (
    <div
      className={
        'f-image-upload' +
        (kind === 'avatar' ? ' f-image-upload--avatar' : '') +
        (className ? ' ' + className : '')
      }
    >
      <div className="f-image-upload-head">
        <span className="f-label">{label}</span>
        {description && <span className="f-hint">{description}</span>}
      </div>
      <div
        className={
          'f-image-upload-preview' +
          (kind === 'avatar' ? ' f-image-upload-preview--avatar' : '')
        }
      >
        {preview ? (
          <img className="f-image-upload-img" src={preview} alt={`${label} preview`} />
        ) : value ? (
          <MediaImage
            reference={value}
            ownerId={ownerId}
            alt={`${label} preview`}
            prefer={kind === 'avatar' ? 'thumbnail' : 'full'}
          />
        ) : (
          <span className="f-hint">No {noun} yet</span>
        )}
      </div>
      <div className="f-image-upload-actions">
        <input
          ref={inputRef}
          id={id}
          className="f-file-input"
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          disabled={off}
          tabIndex={-1}
          aria-label={`Upload ${noun} image`}
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            void choose(file)
          }}
        />
        <button
          type="button"
          className="f-btn f-btn--secondary f-btn--sm"
          disabled={off}
          onClick={() => inputRef.current?.click()}
        >
          <UploadSimple size={16} aria-hidden="true" />
          {busy ? `Uploading ${noun}…` : value || preview ? `Replace ${noun}` : `Choose ${noun}`}
        </button>
        {value && onRemove && (
          <button
            type="button"
            className="f-btn f-btn--ghost f-btn--sm"
            disabled={off}
            onClick={remove}
          >
            Remove {noun}
          </button>
        )}
      </div>
      {busy && (
        <span className="f-hint" role="status">
          Uploading {noun}…
        </span>
      )}
      {info && <span className="f-hint">{info}</span>}
      {error && (
        <span className="f-field-error" role="alert">
          {error}
        </span>
      )}
    </div>
  )
}
