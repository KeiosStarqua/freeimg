import { Fragment, useEffect, useState, type ReactNode } from 'react'
import {
  Bell,
  BookmarkSimple,
  Camera,
  Cat,
  Compass,
  GameController,
  GearSix,
  Image as ImageIcon,
  Images,
  Leaf,
  MagnifyingGlass,
  Palette,
  Plus,
  Smiley,
  TrendUp,
  UploadSimple,
  UserCircle,
  Users,
} from '@phosphor-icons/react'
import { UploadPanel } from '../features/upload/UploadPanel.tsx'
import { ViewerPanel } from '../features/viewer/ViewerPanel.tsx'
import { HistoryPanel, addHistory, loadHistory } from '../features/history/HistoryPanel.tsx'
import { ExplorePanel } from '../features/explore/ExplorePanel.tsx'
import { AlbumsPanel } from '../features/albums/AlbumsPanel.tsx'
import { useTheme, type ThemeChoice } from '../features/network/theme.ts'

type View = 'upload' | 'explore' | 'library' | 'albums' | 'settings'

const VIEWS: View[] = ['upload', 'explore', 'library', 'albums', 'settings']

const TOPICS = [
  { label: 'Photography', icon: <Camera size={20} /> },
  { label: 'Art', icon: <Palette size={20} /> },
  { label: 'Anime', icon: <Cat size={20} /> },
  { label: 'Memes', icon: <Smiley size={20} /> },
  { label: 'Gaming', icon: <GameController size={20} /> },
  { label: 'Nature', icon: <Leaf size={20} /> },
] as const

function parseHash(): { token: string; view: View } {
  const hash = location.hash.replace(/^#/, '')
  const tokenMatch = hash.match(/^i=(.+)$/)
  if (tokenMatch) return { token: tokenMatch[1], view: 'explore' }
  const view = VIEWS.find((v) => v === hash)
  return { token: '', view: view ?? 'explore' }
}

function go(view: View) {
  const hash = '#' + view
  if (location.hash === hash) return
  location.hash = hash
}

const THEME_OPTIONS: { value: ThemeChoice; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'dark', label: 'Dark' },
  { value: 'light', label: 'Light' },
]

const INDEX_REASON = 'Requires a public index that does not exist in this client'

export function FimgurApp() {
  const [{ token, view }, setRoute] = useState(parseHash)
  const [historyVersion, setHistoryVersion] = useState(0)
  const [hasHistory, setHasHistory] = useState(() => loadHistory().length > 0)
  const { choice: theme, set: setTheme } = useTheme()

  useEffect(() => {
    const onChange = () => setRoute(parseHash())
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  const uploaded = (r: { token: string; name: string; width: number; height: number }) => {
    addHistory({ token: r.token, name: r.name, width: r.width, height: r.height, at: Date.now() })
    setHistoryVersion((v) => v + 1)
    setHasHistory(true)
  }

  const sideLink = (target: View, label: string, icon: ReactNode) => (
    <a
      className="f-side-link"
      href={'#' + target}
      aria-current={view === target ? 'page' : undefined}
      onClick={(e) => {
        e.preventDefault()
        go(target)
      }}
    >
      {icon}
      <span>{label}</span>
    </a>
  )

  const sideUnavailable = (label: string, icon: ReactNode) => (
    <button
      type="button"
      className="f-side-link"
      disabled
      title={INDEX_REASON}
      aria-label={`${label} — ${INDEX_REASON}`}
    >
      {icon}
      <span>{label}</span>
    </button>
  )

  const openViewer = (t: string) => {
    location.hash = '#i=' + t
  }

  return (
    <div className="fimgur">
      <header className="f-header">
        <div className="f-header-inner">
          <a className="f-brand" href="#explore" onClick={(e) => { e.preventDefault(); go('explore') }}>
            <span className="f-brand-mark" aria-hidden="true"><ImageIcon size={20} weight="fill" /></span>
            <span>fimgur<span className="f-brand-dot">.</span></span>
          </a>
          <label className="f-search">
            <span className="f-search-icon" aria-hidden="true"><MagnifyingGlass size={20} /></span>
            <input
              className="f-input f-search-input"
              type="search"
              placeholder="Search images, albums and tags"
              disabled
              aria-label="Search images, albums and tags — unavailable without a public index"
              title={INDEX_REASON}
            />
          </label>
          <div className="f-header-actions">
            <a
              className="f-btn f-btn--primary"
              href="#upload"
              onClick={(e) => { e.preventDefault(); go('upload') }}
            >
              <Plus size={18} weight="bold" aria-hidden="true" />
              <span>Upload</span>
            </a>
            <button
              type="button"
              className="f-btn f-btn--icon f-btn--ghost"
              disabled
              aria-label={`Notifications — ${INDEX_REASON}`}
              title={INDEX_REASON}
            >
              <Bell size={22} aria-hidden="true" />
            </button>
            <a
              className="f-btn f-btn--icon f-btn--ghost f-avatar"
              href="#settings"
              aria-label="Settings"
              title="Settings"
              aria-current={view === 'settings' ? 'page' : undefined}
              onClick={(e) => { e.preventDefault(); go('settings') }}
            >
              <UserCircle size={28} weight="fill" aria-hidden="true" />
            </a>
          </div>
        </div>
      </header>

      <div className="f-shell">
        <aside className="f-sidebar">
          <nav className="f-side-nav" aria-label="Main navigation">
            {sideLink('explore', 'Explore', <Compass size={20} aria-hidden="true" />)}
            {sideUnavailable('Trending', <TrendUp size={20} aria-hidden="true" />)}
            {sideUnavailable('Following', <Users size={20} aria-hidden="true" />)}
            {sideUnavailable('Bookmarks', <BookmarkSimple size={20} aria-hidden="true" />)}
            {sideLink('library', 'My uploads', <Images size={20} aria-hidden="true" />)}
          </nav>
          <div className="f-side-section">
            <p className="f-side-title">Topics</p>
            <nav className="f-side-nav" aria-label="Topics">
              {TOPICS.map((topic) => (
                <Fragment key={topic.label}>{sideUnavailable(topic.label, topic.icon)}</Fragment>
              ))}
            </nav>
          </div>
          <p className="f-sidebar-foot">
            <span className="f-side-status-dot" aria-hidden="true" />
            <span>Freenet · availability per image</span>
          </p>
        </aside>

        <main className="f-main" id="main">
          {view === 'upload' && (
            <div className="f-page">
              <div className="f-page-head">
                <h1 className="f-page-title">Share freely on Freenet</h1>
                <p className="f-page-sub">Images are encoded into immutable FreeMedia objects on your local Freenet node. Links carry a reference, never the image bytes.</p>
              </div>
              <UploadPanel onUploaded={uploaded} />
              {hasHistory && <HistoryPanel version={historyVersion} onOpen={openViewer} />}
            </div>
          )}
          {view === 'explore' && (
            <ExplorePanel version={historyVersion} hasUploads={hasHistory} onOpen={openViewer} />
          )}
          {view === 'library' && (
            <div className="f-page">
              <div className="f-page-head">
                <h1 className="f-page-title">My uploads</h1>
                <p className="f-page-sub">Images uploaded from this device. Thumbnails load from Freenet when reachable; availability reflects what was actually retrieved.</p>
              </div>
              <HistoryPanel version={historyVersion} hideHeader label="My uploads" onOpen={openViewer} />
            </div>
          )}
          {view === 'albums' && <AlbumsPanel />}
          {view === 'settings' && (
            <div className="f-page f-page--reading">
              <div className="f-page-head">
                <h1 className="f-page-title">Settings</h1>
                <p className="f-page-sub">Appearance and local storage for this browser.</p>
              </div>
              <section className="f-card">
                <h2 className="f-section-title">Appearance</h2>
                <div className="f-field">
                  <span className="f-label">Theme</span>
                  <div className="f-row" role="group" aria-label="Theme">
                    {THEME_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        className="f-chip"
                        aria-pressed={theme === opt.value}
                        onClick={() => setTheme(opt.value)}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <p className="f-hint">Your choice is stored in this browser only.</p>
                </div>
              </section>
              <section className="f-card">
                <h2 className="f-section-title">Storage &amp; network</h2>
                <p className="f-hint">Only share references, file names, dimensions, and timestamps are kept in this browser&apos;s local history. No image bytes or private keys are stored locally.</p>
                <p className="f-hint">Fimgur talks to your local Freenet node. A successful retrieval means the content was available when last checked — it does not guarantee permanent retention or global replication, and images cannot be deleted from the network.</p>
              </section>
            </div>
          )}
        </main>
      </div>

      <nav className="f-bottom-nav" aria-label="Mobile navigation">
        <a className="f-bottom-link" href="#explore" aria-current={view === 'explore' ? 'page' : undefined} onClick={(e) => { e.preventDefault(); go('explore') }}>
          <Compass size={20} aria-hidden="true" /><span>Explore</span>
        </a>
        <a className="f-bottom-link" href="#upload" aria-current={view === 'upload' ? 'page' : undefined} onClick={(e) => { e.preventDefault(); go('upload') }}>
          <UploadSimple size={20} aria-hidden="true" /><span>Upload</span>
        </a>
        <a className="f-bottom-link" href="#library" aria-current={view === 'library' ? 'page' : undefined} onClick={(e) => { e.preventDefault(); go('library') }}>
          <Images size={20} aria-hidden="true" /><span>My uploads</span>
        </a>
        <a className="f-bottom-link" href="#settings" aria-current={view === 'settings' ? 'page' : undefined} onClick={(e) => { e.preventDefault(); go('settings') }}>
          <GearSix size={20} aria-hidden="true" /><span>Settings</span>
        </a>
      </nav>

      {token && <ViewerPanel token={token} />}
    </div>
  )
}
