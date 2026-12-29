import { useEffect, useState, type ReactNode } from 'react'
import {
  Bell,
  BookmarkSimple,
  Camera,
  Cat,
  ChatCircleDots,
  Compass,
  GameController,
  GearSix,
  Image as ImageIcon,
  Images,
  Leaf,
  MagnifyingGlass,
  Palette,
  Plus,
  ShieldWarning,
  Smiley,
  TrendUp,
  UploadSimple,
  UserCircle,
  Users,
  Folders,
} from '@phosphor-icons/react'
import { parseFimgurRoute, type FimgurRoute } from '@fimgur/core'
import { UploadPanel } from '../features/upload/UploadPanel.tsx'
import { ViewerPanel } from '../features/viewer/ViewerPanel.tsx'
import { HistoryPanel, addHistory, loadHistory } from '../features/history/HistoryPanel.tsx'
import { AlbumsPanel } from '../features/albums/AlbumsPanel.tsx'
import { useTheme, type ThemeChoice } from '../features/network/theme.ts'
import { SessionProvider, useSession } from '../features/social/session.tsx'
import { IdentityPanel } from '../features/social/IdentityPanel.tsx'
import { ReleaseCard } from '../features/social/ReleaseCard.tsx'
import { PublishersCard } from '../features/social/PublishersCard.tsx'
import { PostPanel } from '../features/social/PostPanel.tsx'
import { ModerationPanel } from '../features/social/ModerationPanel.tsx'
import { MessagesPanel } from '../features/social/MessagesPanel.tsx'
import { NotificationsPanel } from '../features/social/NotificationsPanel.tsx'
import {
  BookmarksPanel,
  CollectionPanel,
  ExplorePanel,
  FollowingPanel,
  ProfilePanel,
  SearchPanel,
  TagPanel,
  TrendingPanel,
} from '../features/social/FeedPanels.tsx'

type View =
  | 'upload'
  | 'explore'
  | 'library'
  | 'albums'
  | 'bookmarks'
  | 'notifications'
  | 'messages'
  | 'moderation'
  | 'settings'

const VIEWS: View[] = [
  'upload',
  'explore',
  'library',
  'albums',
  'bookmarks',
  'notifications',
  'messages',
  'moderation',
  'settings',
]

const TOPICS = [
  { label: 'Photography', tag: 'photography', icon: <Camera size={20} /> },
  { label: 'Art', tag: 'art', icon: <Palette size={20} /> },
  { label: 'Anime', tag: 'anime', icon: <Cat size={20} /> },
  { label: 'Memes', tag: 'memes', icon: <Smiley size={20} /> },
  { label: 'Gaming', tag: 'gaming', icon: <GameController size={20} /> },
  { label: 'Nature', tag: 'nature', icon: <Leaf size={20} /> },
] as const

type ParsedRoute =
  | { kind: 'view'; view: View; query: string }
  | { kind: 'social'; route: FimgurRoute }

function parseHash(): ParsedRoute {
  if (typeof location === 'undefined') return { kind: 'view', view: 'explore', query: '' }
  const raw = location.hash || ''
  let route: FimgurRoute | null = null
  try {
    route = parseFimgurRoute(raw)
  } catch {
    route = null
  }
  if (route) return { kind: 'social', route }
  const hash = raw.replace(/^#/, '')
  const qAt = hash.indexOf('?')
  const path = qAt >= 0 ? hash.slice(0, qAt) : hash
  const query = qAt >= 0 ? hash.slice(qAt + 1) : ''
  const view = VIEWS.find((v) => v === path)
  return { kind: 'view', view: view ?? 'explore', query }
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
  return (
    <SessionProvider>
      <FimgurShell />
    </SessionProvider>
  )
}

function FimgurShell() {
  const session = useSession()
  const [route, setRoute] = useState<ParsedRoute>(parseHash)
  const [searchText, setSearchText] = useState('')
  const [historyVersion, setHistoryVersion] = useState(0)
  const [hasHistory, setHasHistory] = useState(() => loadHistory().length > 0)
  const { choice: theme, set: setTheme } = useTheme()

  useEffect(() => {
    const onChange = () => setRoute(parseHash())
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  useEffect(() => {
    if (route.kind === 'social' && route.route.name === 'search') {
      setSearchText(route.route.query)
    }
  }, [route])

  const uploaded = (r: {
    token: string
    name: string
    width: number
    height: number
    authorId?: string
    postId?: string
  }) => {
    addHistory({
      token: r.token,
      name: r.name,
      width: r.width,
      height: r.height,
      at: Date.now(),
      ...(r.authorId ? { authorId: r.authorId } : {}),
      ...(r.postId ? { postId: r.postId } : {}),
    })
    setHistoryVersion((v) => v + 1)
    setHasHistory(true)
  }

  const view: View = route.kind === 'view' ? route.view : route.route.name === 'media' ? 'explore' : 'explore'
  const activeSide: string =
    route.kind === 'view'
      ? route.view
      : route.route.name === 'trending'
        ? 'trending'
        : route.route.name === 'following'
          ? 'following'
          : route.route.name === 'collection' &&
              session.key?.publicKeyHex === route.route.owner &&
              route.route.collectionId === 'bookmarks'
            ? 'bookmarks'
            : route.route.name === 'collection'
              ? 'albums'
              : route.route.name === 'media'
                ? 'explore'
                : ''

  const sideLink = (viewTarget: View | string, label: string, icon: ReactNode, href?: string, active = activeSide === viewTarget) => (
    <a
      className="f-side-link"
      href={href ?? '#' + viewTarget}
      aria-current={active ? 'page' : undefined}
      onClick={(e) => {
        if (href || !VIEWS.includes(viewTarget as View)) return
        e.preventDefault()
        go(viewTarget as View)
      }}
    >
      {icon}
      <span>{label}</span>
    </a>
  )

  const openViewer = (t: string) => {
    location.hash = '#/i/' + t
  }

  const identityLabel = session.identity
    ? `@${session.identity.username}`
    : session.status === 'unlocked'
      ? 'Identity pending publish'
      : session.status === 'locked'
        ? 'Identity locked'
        : 'No identity yet'

  const mainContent = (() => {
    if (route.kind === 'social') {
      const r = route.route
      switch (r.name) {
        case 'post':
          return <PostPanel authorId={r.authorId} postId={r.postId} />
        case 'identity':
          return <ProfilePanel identityId={r.identityId} />
        case 'tag':
          return <TagPanel tag={r.tag} />
        case 'collection':
          return <CollectionPanel owner={r.owner} collectionId={r.collectionId} />
        case 'search':
          return <SearchPanel query={r.query} />
        case 'following':
          return <FollowingPanel />
        case 'trending':
          return <TrendingPanel />
        case 'media':
          return <ExplorePanel />
      }
    }
    switch (view) {
      case 'upload':
        return (
          <div className="f-page">
            <div className="f-page-head">
              <h1 className="f-page-title">Share freely on Freenet</h1>
              <p className="f-page-sub">
                Uploads become immutable FreeMedia objects plus a signed social post contract. Links carry a stable post reference, never the image bytes.
              </p>
            </div>
            {session.status !== 'unlocked' && <IdentityPanel />}
            <UploadPanel onUploaded={uploaded} />
            {hasHistory && <HistoryPanel version={historyVersion} onOpen={openViewer} />}
          </div>
        )
      case 'explore':
        return <ExplorePanel />
      case 'library':
        return (
          <div className="f-page">
            <div className="f-page-head">
              <h1 className="f-page-title">My uploads</h1>
              <p className="f-page-sub">Images uploaded from this device. Thumbnails load from Freenet when reachable; availability reflects what was actually retrieved.</p>
            </div>
            <HistoryPanel version={historyVersion} hideHeader label="My uploads" onOpen={openViewer} />
          </div>
        )
      case 'albums':
        return <AlbumsPanel />
      case 'bookmarks':
        return <BookmarksPanel />
      case 'notifications':
        return <NotificationsPanel />
      case 'messages':
        return <MessagesPanel initialRecipient={new URLSearchParams(route.kind === 'view' ? route.query : '').get('to') ?? ''} />
      case 'moderation':
        return <ModerationPanel />
      case 'settings':
        return (
          <div className="f-page f-page--reading">
            <div className="f-page-head">
              <h1 className="f-page-title">Settings</h1>
              <p className="f-page-sub">Identity vault, social contracts, appearance and local storage for this browser.</p>
            </div>
            <IdentityPanel />
            <PublishersCard />
            <ReleaseCard />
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
              <p className="f-hint">
                The encrypted identity vault lives in the {session.backend === 'delegate' ? 'Freenet node user-vault delegate' : 'browser local storage (dev mode)'}; image bytes are never stored locally. History keeps share references, names, dimensions and timestamps in localStorage.
              </p>
              <p className="f-hint">
                Fimgur talks to your local Freenet node. A successful retrieval means the content was available when last checked; published contracts and images cannot be erased from the network.
              </p>
            </section>
          </div>
        )
    }
  })()

  return (
    <div className="fimgur">
      <header className="f-header">
        <div className="f-header-inner">
          <a className="f-brand" href="#explore" onClick={(e) => { e.preventDefault(); go('explore') }}>
            <span className="f-brand-mark" aria-hidden="true"><ImageIcon size={20} weight="fill" /></span>
            <span>fimgur<span className="f-brand-dot">.</span></span>
          </a>
          <form
            className="f-search"
            role="search"
            onSubmit={(e) => {
              e.preventDefault()
              location.hash = '#/search?q=' + encodeURIComponent(searchText.trim())
            }}
          >
            <span className="f-search-icon" aria-hidden="true"><MagnifyingGlass size={20} /></span>
            <input
              className="f-input f-search-input"
              type="search"
              placeholder="Search posts and tags, or @handle"
              aria-label="Search posts and tags"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
            />
          </form>
          <div className="f-header-actions">
            <a
              className="f-btn f-btn--primary"
              href="#upload"
              onClick={(e) => { e.preventDefault(); go('upload') }}
            >
              <Plus size={18} weight="bold" aria-hidden="true" />
              <span>Upload</span>
            </a>
            <a
              className="f-btn f-btn--icon f-btn--ghost"
              href="#notifications"
              aria-label="Notifications"
              title="Notifications"
              aria-current={view === 'notifications' ? 'page' : undefined}
            >
              <Bell size={22} aria-hidden="true" />
            </a>
            <a
              className="f-btn f-btn--icon f-btn--ghost"
              href="#messages"
              aria-label="Messages"
              title="Messages"
              aria-current={view === 'messages' ? 'page' : undefined}
            >
              <ChatCircleDots size={22} aria-hidden="true" />
            </a>
            <a
              className="f-btn f-btn--icon f-btn--ghost f-avatar"
              href={session.identity ? '#/u/' + session.identity.publicKey : '#settings'}
              aria-label="Identity and settings"
              title={identityLabel}
              aria-current={view === 'settings' ? 'page' : undefined}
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
            {sideLink('trending', 'Trending', <TrendUp size={20} aria-hidden="true" />, '#/trending')}
            {sideLink('following', 'Following', <Users size={20} aria-hidden="true" />, '#/following')}
            {sideLink('bookmarks', 'Bookmarks', <BookmarkSimple size={20} aria-hidden="true" />)}
            {sideLink('library', 'My uploads', <Images size={20} aria-hidden="true" />)}
            {sideLink('albums', 'Collections', <Folders size={20} aria-hidden="true" />)}
            {sideLink('notifications', 'Notifications', <Bell size={20} aria-hidden="true" />)}
            {sideLink('messages', 'Messages', <ChatCircleDots size={20} aria-hidden="true" />)}
            {sideLink('moderation', 'Moderation', <ShieldWarning size={20} aria-hidden="true" />)}
          </nav>
          <div className="f-side-section">
            <p className="f-side-title">Topics</p>
            <nav className="f-side-nav" aria-label="Topics">
              {TOPICS.map((topic) => (
                <a key={topic.tag} className="f-side-link" href={'#/tag/' + topic.tag}>
                  {topic.icon}
                  <span>{topic.label}</span>
                </a>
              ))}
            </nav>
          </div>
          <p className="f-sidebar-foot">
            <span className="f-side-status-dot" aria-hidden="true" />
            <span>{identityLabel}</span>
          </p>
        </aside>

        <main className="f-main" id="main">
          {mainContent}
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

      {route.kind === 'social' && route.route.name === 'media' && <ViewerPanel token={route.route.token} />}
    </div>
  )
}
