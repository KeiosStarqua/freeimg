import { useState } from 'react'
import { Compass } from 'lucide-react'
import { loadHistory } from '../history/HistoryPanel.tsx'
import { EmptyState } from '../ui/components.tsx'

export function ExplorePanel() {
  const [hasLibrary] = useState(() => loadHistory().length > 0)

  return (
    <section className="f-section f-section--plain" aria-labelledby="f-explore-title">
      <div className="f-page-head">
        <h2 id="f-explore-title" className="f-page-title">Explore</h2>
        <p className="f-page-sub">Discover images shared on Freenet.</p>
      </div>
      <div className="f-card">
        <div className="f-row" role="group" aria-label="Sort order">
          <button type="button" className="f-chip" aria-pressed="true" disabled>
            New
          </button>
          <button type="button" className="f-chip" disabled title="Popular requires a public index with observable ranking">
            Popular
          </button>
        </div>
        <label className="f-field">
          <span className="f-label">Search public images</span>
          <input
            className="f-input"
            type="search"
            placeholder="Search is unavailable"
            disabled
            aria-describedby="f-explore-hint"
          />
        </label>
        <p id="f-explore-hint" className="f-hint">
          Sorting, topic filters, and search require a public index that does not exist in this client. No rankings or counts are shown.
        </p>
      </div>
      <EmptyState
        icon={<Compass size={28} aria-hidden="true" />}
        title="No public index is available in this client"
        description="Your device's uploads appear in Library, and #i= links open directly in the viewer."
        action={
          <a className="f-btn f-btn--primary" href={hasLibrary ? '#library' : '#upload'}>
            {hasLibrary ? 'Go to Library' : 'Upload an image'}
          </a>
        }
      />
    </section>
  )
}
