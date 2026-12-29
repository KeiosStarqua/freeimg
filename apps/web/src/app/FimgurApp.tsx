import { useEffect, useState, type ReactNode } from 'react'
import {
  Compass,
  FolderHeart,
  Image as ImageIcon,
  Images,
  Moon,
  Settings2,
  Sun,
  Upload as UploadIcon,
} from 'lucide-react'
import { UploadPanel } from '../features/upload/UploadPanel.tsx'
import { ViewerPanel } from '../features/viewer/ViewerPanel.tsx'
import { HistoryPanel, addHistory, loadHistory } from '../features/history/HistoryPanel.tsx'
import { ExplorePanel } from '../features/explore/ExplorePanel.tsx'
import { AlbumsPanel } from '../features/albums/AlbumsPanel.tsx'
import { useTheme, type ThemeChoice } from '../features/network/theme.ts'

type View = 'upload' | 'explore' | 'library' | 'albums' | 'settings'

const VIEWS: View[] = ['upload', 'explore', 'library', 'albums', 'settings']

function parseHash(): { token: string; view: View } {
  const hash = location.hash.replace(/^#/, '')
  const tokenMatch = hash.match(/^i=(.+)$/)
  if (tokenMatch) return { token: tokenMatch[1], view: 'upload' }
  const view = VIEWS.find((v) => v === hash)
  return { token: '', view: view ?? 'upload' }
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

  const navLink = (target: View, label: string, icon: ReactNode) => (
    <a
      className="f-nav-link"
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

  return (
    <div className="fimgur">
      <header className="f-header">
        <div className="f-header-inner">
          <a className="f-brand" href="#upload" onClick={(e) => { e.preventDefault(); go('upload') }}>
            <span className="f-brand-mark" aria-hidden="true"><ImageIcon size={20} strokeWidth={2} /></span>
            <span>Fimgur</span>
          </a>
          <nav className="f-nav" aria-label="Main navigation">
            {navLink('explore', 'Explore', <Compass size={18} aria-hidden="true" />)}
            {navLink('library', 'Library', <FolderHeart size={18} aria-hidden="true" />)}
            {navLink('albums', 'Albums', <Images size={18} aria-hidden="true" />)}
          </nav>
          <div className="f-header-actions">
            <button
              type="button"
              className="f-btn f-btn--icon f-btn--ghost"
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title="Appearance"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            >
              {theme === 'dark' ? <Sun size={20} aria-hidden="true" /> : <Moon size={20} aria-hidden="true" />}
            </button>
            <a
              className="f-btn f-btn--icon f-btn--ghost"
              href="#settings"
              aria-label="Settings"
              title="Settings"
              aria-current={view === 'settings' ? 'page' : undefined}
              onClick={(e) => { e.preventDefault(); go('settings') }}
            >
              <Settings2 size={20} aria-hidden="true" />
            </a>
            <a className="f-btn f-btn--primary" href="#upload" onClick={(e) => { e.preventDefault(); go('upload') }}>
              <UploadIcon size={18} aria-hidden="true" />
              <span>Upload</span>
            </a>
          </div>
        </div>
      </header>

      <main className="f-main" id="main">
        {view === 'upload' && (
          <div className="f-page">
            <div className="f-page-head">
              <h1 className="f-page-title">Share freely on Freenet</h1>
              <p className="f-page-sub">Images are encoded into immutable FreeMedia objects on your local Freenet node. Links carry a reference, never the image bytes.</p>
            </div>
            <UploadPanel onUploaded={uploaded} />
            {hasHistory && <HistoryPanel version={historyVersion} onOpen={(t) => { location.hash = '#i=' + t }} />}
          </div>
        )}
        {view === 'explore' && <ExplorePanel />}
        {view === 'library' && (
          <div className="f-page">
            <div className="f-page-head">
              <h1 className="f-page-title">Library</h1>
              <p className="f-page-sub">Images uploaded from this device. Thumbnails load from Freenet when reachable; availability reflects what was actually retrieved.</p>
            </div>
            <HistoryPanel version={historyVersion} hideHeader onOpen={(t) => { location.hash = '#i=' + t }} />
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

      <nav className="f-bottom-nav" aria-label="Mobile navigation">
        <a className="f-bottom-link" href="#explore" aria-current={view === 'explore' ? 'page' : undefined} onClick={(e) => { e.preventDefault(); go('explore') }}>
          <Compass size={20} aria-hidden="true" /><span>Explore</span>
        </a>
        <a className="f-bottom-link" href="#upload" aria-current={view === 'upload' ? 'page' : undefined} onClick={(e) => { e.preventDefault(); go('upload') }}>
          <UploadIcon size={20} aria-hidden="true" /><span>Upload</span>
        </a>
        <a className="f-bottom-link" href="#library" aria-current={view === 'library' ? 'page' : undefined} onClick={(e) => { e.preventDefault(); go('library') }}>
          <FolderHeart size={20} aria-hidden="true" /><span>Library</span>
        </a>
        <a className="f-bottom-link" href="#settings" aria-current={view === 'settings' ? 'page' : undefined} onClick={(e) => { e.preventDefault(); go('settings') }}>
          <Settings2 size={20} aria-hidden="true" /><span>Settings</span>
        </a>
      </nav>

      {token && <ViewerPanel token={token} />}
    </div>
  )
}
