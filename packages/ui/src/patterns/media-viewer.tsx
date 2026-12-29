import { DownloadSimple } from '@phosphor-icons/react'
import { cn } from '../lib/utils.ts'

export function MediaViewer({
  src,
  alt,
  name,
  dimensions,
  sizeLabel,
  downloadUrl,
  downloadName,
}: {
  src: string
  alt: string
  name?: string
  dimensions?: string
  sizeLabel?: string
  downloadUrl?: string
  downloadName?: string
}) {
  const meta = [name, dimensions, sizeLabel].filter(Boolean).join(' · ')
  return (
    <div className={cn('fui-media-viewer')}>
      <div className="fui-media-viewer-stage">
        <img src={src} alt={alt} />
      </div>
      <div className="fui-media-viewer-bar">
        {meta ? <p className="fui-media-viewer-meta">{meta}</p> : null}
        <a
          className="fui-button"
          data-variant="primary"
          href={downloadUrl ?? src}
          download={downloadName ?? name}
        >
          <DownloadSimple size={20} aria-hidden="true" />
          Download
        </a>
      </div>
    </div>
  )
}
