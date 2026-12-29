import { CaretDown, Compass, SquaresFour, TrendUp } from '@phosphor-icons/react'
import { HistoryPanel } from '../history/HistoryPanel.tsx'
import { EmptyState } from '../ui/components.tsx'

const TOPICS = ['All', 'Photography', 'Art', 'Anime', 'Memes', 'Gaming', 'Nature'] as const

export function ExplorePanel({
  version,
  hasUploads,
  onOpen,
}: {
  version: number
  hasUploads: boolean
  onOpen: (token: string) => void
}) {
  return (
    <section className="f-explore" aria-labelledby="f-explore-title">
      <div className="f-explore-head">
        <div className="f-page-head">
          <h1 id="f-explore-title" className="f-page-title">Explore</h1>
          <p className="f-page-sub">Discover something worth sharing.</p>
        </div>
        <div className="f-explore-controls">
          <button
            type="button"
            className="f-select-btn"
            disabled
            aria-label="Grid view — only the grid view is available"
            title="Only the grid view is available"
          >
            <SquaresFour size={20} aria-hidden="true" />
            <CaretDown size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="f-select-btn"
            disabled
            aria-label="Trending — requires a public index"
            title="Trending requires a public index"
          >
            <TrendUp size={20} aria-hidden="true" />
            <span>Trending</span>
            <CaretDown size={16} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="f-chip-row" role="group" aria-label="Topics">
        {TOPICS.map((topic, index) => (
          <button
            key={topic}
            type="button"
            className="f-chip"
            aria-pressed={index === 0}
            disabled
            aria-label={`${topic}${index === 0 ? '' : ' — requires a public index'}`}
            title={index === 0 ? undefined : 'Topics require a public index'}
          >
            {topic}
          </button>
        ))}
      </div>

      <p className="f-explore-note">
        Public discovery is unavailable in this client — showing images uploaded from this device.
      </p>

      {hasUploads ? (
        <HistoryPanel version={version} hideHeader label="Your uploads" onOpen={onOpen} />
      ) : (
        <EmptyState
          icon={<Compass size={28} aria-hidden="true" />}
          title="No uploads on this device yet"
          description="Search, topics, and trending need a public index that does not exist in this client. Upload an image to create a shareable Freenet link, then find it here."
          action={
            <a className="f-btn f-btn--primary" href="#upload">Upload an image</a>
          }
        />
      )}
    </section>
  )
}
