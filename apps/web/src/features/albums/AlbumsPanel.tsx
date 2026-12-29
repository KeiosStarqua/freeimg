import { Folders } from '@phosphor-icons/react'
import { EmptyState } from '../ui/components.tsx'

export function AlbumsPanel() {
  return (
    <section className="f-section f-section--plain" aria-labelledby="f-albums-title">
      <div className="f-page-head">
        <h2 id="f-albums-title" className="f-page-title">Albums</h2>
        <p className="f-page-sub">Collections of images shared together.</p>
      </div>
      <div className="f-album-grid">
        <EmptyState
          icon={<Folders size={28} aria-hidden="true" />}
          title="No albums yet"
          description="Albums are not stored by this client yet — images are shared individually by link."
          action={<a className="f-btn f-btn--secondary" href="#library">Go to Library</a>}
        />
      </div>
    </section>
  )
}
