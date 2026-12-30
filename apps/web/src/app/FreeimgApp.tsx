import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  ArrowSquareOut,
  ArrowUpRight,
  Bell,
  BookmarkSimple,
  Broadcast,
  Camera,
  Cat,
  ChatCircleDots,
  Code,
  Compass,
  Database,
  Desktop,
  GameController,
  GearSix,
  GitBranch,
  Image as ImageIcon,
  Images,
  Leaf,
  MagnifyingGlass,
  Moon,
  Palette,
  Plus,
  ShieldWarning,
  Smiley,
  Sun,
  TrendUp,
  UploadSimple,
  UserCircle,
  Users,
  Folders,
} from '@phosphor-icons/react'
import { parseFreeimgRoute, type FreeimgRoute } from '@freeimg/core'
import { UploadChip, UploadPanel } from '../features/upload/UploadPanel.tsx'
import { UploadProvider } from '../features/upload/upload-manager.tsx'
import { ViewerPanel } from '../features/viewer/ViewerPanel.tsx'
import { HistoryPanel, addHistory, loadHistory } from '../features/history/HistoryPanel.tsx'
import { LibraryPanel } from '../features/social/FeedPanels.tsx'
import { AlbumsPanel } from '../features/albums/AlbumsPanel.tsx'
import { useTheme, type ThemeChoice } from '../features/network/theme.ts'
import { SessionProvider, useSession } from '../features/social/session.tsx'
import { IdentityAvatar } from '../features/social/components.tsx'
import { IdentityPanel } from '../features/social/IdentityPanel.tsx'
import { ReleaseCard } from '../features/social/ReleaseCard.tsx'
import { PublishersCard } from '../features/social/PublishersCard.tsx'
import { PostPanel } from '../features/social/PostPanel.tsx'
import { ModerationPanel } from '../features/social/ModerationPanel.tsx'
import { MessagesPanel } from '../features/social/MessagesPanel.tsx'
import { NotificationsPanel } from '../features/social/NotificationsPanel.tsx'
import { flushPendingViews } from '../features/social/views.ts'
import { CopyButton } from '../features/ui/components.tsx'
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
  { label: 'Photography', tag: 'photography', icon: <Camera size={18} /> },
  { label: 'Art', tag: 'art', icon: <Palette size={18} /> },
  { label: 'Anime', tag: 'anime', icon: <Cat size={18} /> },
  { label: 'Memes', tag: 'memes', icon: <Smiley size={18} /> },
  { label: 'Gaming', tag: 'gaming', icon: <GameController size={18} /> },
  { label: 'Nature', tag: 'nature', icon: <Leaf size={18} /> },
] as const

type ParsedRoute =
  | { kind: 'view'; view: View; query: string }
  | { kind: 'social'; route: FreeimgRoute }

function parseHash(): ParsedRoute {
  if (typeof location === 'undefined') return { kind: 'view', view: 'explore', query: '' }
  const raw = location.hash || ''
  let route: FreeimgRoute | null = null
  try {
    route = parseFreeimgRoute(raw)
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

/* Source code repo shown in the sidebar and Settings. */
const SOURCE_CODE_URL = 'https://tangled.org/taquangkhoi.tngl.sh/freeimg'

const THEME_OPTIONS: { value: ThemeChoice; label: string; icon: ReactNode }[] = [
  { value: 'system', label: 'System', icon: <Desktop size={16} aria-hidden="true" /> },
  { value: 'dark', label: 'Dark', icon: <Moon size={16} aria-hidden="true" /> },
  { value: 'light', label: 'Light', icon: <Sun size={16} aria-hidden="true" /> },
]

export function FreeimgApp() {
  return (
    <SessionProvider>
      <FreeimgShell />
    </SessionProvider>
  )
}

function FreeimgShell() {
  const session = useSession()
  const [route, setRoute] = useState<ParsedRoute>(parseHash)
  const [searchText, setSearchText] = useState('')
  const [historyVersion, setHistoryVersion] = useState(0)
  const [hasHistory, setHasHistory] = useState(() => loadHistory().length > 0)
  const { choice: theme, set: setTheme } = useTheme()
  const searchRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const onChange = () => setRoute(parseHash())
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  useEffect(() => {
    const retry = () => void flushPendingViews()
    void flushPendingViews()
    window.addEventListener('online', retry)
    return () => window.removeEventListener('online', retry)
  }, [])

  useEffect(() => {
    if (route.kind === 'social' && route.route.name === 'search') {
      setSearchText(route.route.query)
    }
  }, [route])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return
      const input = searchRef.current
      if (!input || input.offsetParent === null) return
      e.preventDefault()
      input.focus()
      input.select()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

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

  const view: View = route.kind === 'view' ? route.view : 'explore'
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
              : 'explore'

  const sideLink = (
    target: View | string,
    label: string,
    icon: ReactNode,
    href?: string,
    active = activeSide === target,
  ) => (
    <a
      className="f-side-link"
      href={href ?? '#' + target}
      aria-current={active ? 'page' : undefined}
      onClick={(e) => {
        if (href || !VIEWS.includes(target as View)) return
        e.preventDefault()
        go(target as View)
      }}
    >
      {icon}
      <span>{label}</span>
    </a>
  )

  const openViewer = (t: string) => {
    location.hash = '#/i/' + t
  }

  const guest = session.ephemeral
  const identityLabel = session.identity
    ? `@${session.identity.username}`
    : session.status === 'locked'
      ? 'Guest · identity locked'
      : session.status === 'unlocked'
        ? 'Identity pending publish'
        : 'Guest'
  const identityStatus = session.identity
    ? session.handle
      ? `@${session.handle} · unlocked`
      : 'Unlocked'
    : session.status === 'locked'
      ? 'Locked · uploads use guest key'
      : guest
        ? 'Temporary · save in Settings'
        : 'Set up an identity'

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
          <div className="f-page f-page--upload">
            <div className="f-page-head">
              <h1 className="f-page-title">Upload images</h1>
              <p className="f-page-sub">
                Drop, paste, or choose images. Each one publishes as a signed post on Freenet — no
                setup needed.
              </p>
            </div>
            {session.status === 'locked' && (
              <p className="f-notice" role="status">
                Your saved identity is locked, so uploads sign with a temporary guest key.{' '}
                <a href="#settings">Unlock identity</a>
              </p>
            )}
            {session.status === 'no-vault' && session.ephemeral && (
              <p className="f-notice" role="status">
                Uploads sign with a temporary guest identity.{' '}
                <a href="#settings">Save an identity</a> to keep your name and history.
              </p>
            )}
            <UploadPanel />
            {hasHistory && <HistoryPanel version={historyVersion} onOpen={openViewer} />}
          </div>
        )
      case 'explore':
        return <ExplorePanel />
      case 'library':
        return <LibraryPanel version={historyVersion} onOpen={openViewer} />
      case 'albums':
        return <AlbumsPanel />
      case 'bookmarks':
        return <BookmarksPanel />
      case 'notifications':
        return <NotificationsPanel />
      case 'messages':
        return (
          <MessagesPanel
            initialRecipient={
              new URLSearchParams(route.kind === 'view' ? route.query : '').get('to') ?? ''
            }
          />
        )
      case 'moderation':
        return <ModerationPanel />
      case 'settings':
        return (
          <div className="f-page f-page--settings">
            <div className="f-page-head">
              <h1 className="f-page-title">Settings</h1>
              <p className="f-page-sub">
                Manage your identity, discovery sources, and what this browser remembers.
              </p>
            </div>
            <div className="f-settings-layout">
              <nav className="f-settings-nav" aria-label="Settings sections">
                <a href="#settings-identity">
                  <UserCircle size={18} aria-hidden="true" />
                  <span>Identity</span>
                </a>
                <a href="#settings-discovery">
                  <Broadcast size={18} aria-hidden="true" />
                  <span>Discovery publishers</span>
                </a>
                <a href="#settings-appearance">
                  <Palette size={18} aria-hidden="true" />
                  <span>Appearance</span>
                </a>
                <span className="f-settings-nav-sep" aria-hidden="true" />
                <a href="#settings-release">
                  <GitBranch size={18} aria-hidden="true" />
                  <span>Release registry</span>
                </a>
                <a href="#settings-storage">
                  <Database size={18} aria-hidden="true" />
                  <span>Storage &amp; network</span>
                </a>
                <a href="#settings-source">
                  <Code size={18} aria-hidden="true" />
                  <span>Source code</span>
                </a>
              </nav>
              <div className="f-settings-content">
                <div id="settings-identity" className="f-settings-anchor">
                  <IdentityPanel />
                </div>
                <div id="settings-discovery" className="f-settings-anchor">
                  <PublishersCard />
                </div>
                <div id="settings-appearance" className="f-settings-anchor">
                  <section className="f-card f-settings-card" aria-labelledby="appearance-title">
                    <div className="f-card-head">
                      <h2 id="appearance-title" className="f-section-title">Appearance</h2>
                      <p className="f-hint">Your theme choice is stored in this browser only.</p>
                    </div>
                    <div className="f-segmented" role="group" aria-label="Theme">
                      {THEME_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          className="f-segment"
                          aria-pressed={theme === opt.value}
                          onClick={() => setTheme(opt.value)}
                        >
                          {opt.icon}
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </section>
                </div>
                <section className="f-settings-advanced" aria-labelledby="settings-advanced-title">
                  <h2 id="settings-advanced-title" className="f-settings-group-title">Advanced</h2>
                  <ReleaseCard />
                  <div id="settings-storage" className="f-settings-anchor">
                    <section className="f-card f-settings-card" aria-labelledby="storage-title">
                      <div className="f-card-head">
                        <h2 id="storage-title" className="f-section-title">Storage &amp; network</h2>
                      </div>
                      <p className="f-hint">
                        The encrypted identity vault lives in the{' '}
                        {session.backend === 'delegate'
                          ? 'Freenet node user-vault delegate'
                          : 'browser local storage (dev mode)'}
                        ; image bytes are never stored locally. History keeps share references, names, dimensions and timestamps in localStorage.
                      </p>
                      <p className="f-hint">
                        Freeimg talks to your local Freenet node. A successful retrieval means the content was available when last checked; published contracts and images cannot be erased from the network.
                      </p>
                    </section>
                  </div>
                  <div id="settings-source" className="f-settings-anchor">
                    <section className="f-card f-settings-card" aria-labelledby="source-code-title">
                      <div className="f-card-head">
                        <h2 id="source-code-title" className="f-section-title">
                          <Code size={20} aria-hidden="true" />
                          Source code
                        </h2>
                        <p className="f-hint">
                          Freeimg is open source. Read the code, report issues, or fork it on Tangled.
                        </p>
                      </div>
                      <div className="f-source-row">
                        <a
                          className="f-source-link"
                          href={SOURCE_CODE_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <span className="f-mono">
                            tangled.org/<wbr />taquangkhoi.tngl.sh/<wbr />freeimg
                          </span>
                          <ArrowSquareOut size={18} aria-hidden="true" />
                        </a>
                        <CopyButton value={SOURCE_CODE_URL} label="Copy URL" copiedLabel="Copied URL" />
                      </div>
                    </section>
                  </div>
                </section>
              </div>
            </div>
          </div>
        )
    }
  })()

  return (
    <UploadProvider onUploaded={uploaded}>
    <div className="freeimg">
      <a className="f-skip-link" href="#main">Skip to content</a>
      <header className="f-header">
        <div className="f-header-inner">
          <a
            className="f-brand"
            href="#explore"
            aria-label="Freeimg home"
            onClick={(e) => {
              e.preventDefault()
              go('explore')
            }}
          >
            <span className="f-brand-mark" aria-hidden="true">
              <ImageIcon size={20} weight="fill" />
            </span>
            <span>freeimg<span className="f-brand-dot">.</span></span>
          </a>
          <form
            className="f-search"
            role="search"
            onSubmit={(e) => {
              e.preventDefault()
              location.hash = '#/search?q=' + encodeURIComponent(searchText.trim())
            }}
          >
            <span className="f-search-icon" aria-hidden="true">
              <MagnifyingGlass size={18} />
            </span>
            <input
              ref={searchRef}
              className="f-input f-search-input"
              type="search"
              placeholder="Search posts, tags, or @handle"
              aria-label="Search posts, tags, or @handle"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
            />
            <kbd className="f-search-key" aria-hidden="true">/</kbd>
          </form>
          <div className="f-header-actions">
            <UploadChip />
            <a
              className="f-btn f-btn--primary f-upload-cta"
              href="#upload"
              onClick={(e) => {
                e.preventDefault()
                go('upload')
              }}
            >
              <Plus size={18} weight="bold" aria-hidden="true" />
              <span>Upload</span>
            </a>
            <a
              className="f-btn f-btn--icon f-btn--ghost f-mobile-search"
              href="#/search?q="
              aria-label="Search"
              title="Search"
            >
              <MagnifyingGlass size={22} aria-hidden="true" />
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
              className="f-header-avatar"
              href={session.identity ? '#/u/' + session.identity.publicKey : '#settings'}
              aria-label={session.identity ? `Your profile ${identityLabel}` : 'Identity and settings'}
              title={identityLabel}
              aria-current={view === 'settings' ? 'page' : undefined}
            >
              {session.identity ? (
                <IdentityAvatar identityId={session.identity.publicKey} size={36} link={false} />
              ) : (
                <span className="f-avatar-fallback" aria-hidden="true">
                  <UserCircle size={30} weight="fill" />
                </span>
              )}
            </a>
          </div>
        </div>
      </header>

      <div className="f-shell">
        <aside className="f-sidebar">
          <div className="f-sidebar-scroll">
            <nav className="f-side-nav" aria-label="Main navigation">
              <div className="f-side-group">
                <p className="f-side-title">Browse</p>
                {sideLink('explore', 'Explore', <Compass size={20} aria-hidden="true" />)}
                {sideLink('trending', 'Trending', <TrendUp size={20} aria-hidden="true" />, '#/trending')}
                {sideLink('following', 'Following', <Users size={20} aria-hidden="true" />, '#/following')}
              </div>
              <div className="f-side-group">
                <p className="f-side-title">Your space</p>
                {sideLink('bookmarks', 'Bookmarks', <BookmarkSimple size={20} aria-hidden="true" />)}
                {sideLink('library', 'My uploads', <Images size={20} aria-hidden="true" />)}
                {sideLink('albums', 'Collections', <Folders size={20} aria-hidden="true" />)}
              </div>
              <div className="f-side-group">
                <p className="f-side-title">Inbox</p>
                {sideLink('notifications', 'Notifications', <Bell size={20} aria-hidden="true" />)}
                {sideLink('messages', 'Messages', <ChatCircleDots size={20} aria-hidden="true" />)}
              </div>
              <div className="f-side-group">
                <p className="f-side-title">Trust</p>
                {sideLink('moderation', 'Moderation', <ShieldWarning size={20} aria-hidden="true" />)}
              </div>
            </nav>
            <div className="f-side-section">
              <p className="f-side-title">Topics</p>
              <nav className="f-side-nav" aria-label="Topics">
                {TOPICS.map((topic) => (
                  <a key={topic.tag} className="f-side-link f-side-link--topic" href={'#/tag/' + topic.tag}>
                    {topic.icon}
                    <span>{topic.label}</span>
                  </a>
                ))}
              </nav>
            </div>
          </div>
          <div className="f-side-source">
            <a
              className="f-side-link"
              href={SOURCE_CODE_URL}
              target="_blank"
              rel="noopener noreferrer"
              title={SOURCE_CODE_URL}
            >
              <Code size={20} aria-hidden="true" />
              <span>Source code</span>
              <ArrowUpRight size={16} aria-hidden="true" className="f-side-source-ext" />
            </a>
          </div>
          <a
            className="f-side-identity"
            href={session.identity ? '#/u/' + session.identity.publicKey : '#settings'}
          >
            {session.identity ? (
              <IdentityAvatar identityId={session.identity.publicKey} size={36} link={false} />
            ) : (
              <span className="f-avatar-fallback" aria-hidden="true">
                <UserCircle size={30} weight="fill" />
              </span>
            )}
            <span className="f-side-identity-text">
              <strong>{session.identity ? '@' + session.identity.username : identityLabel}</strong>
              <span>
                <span
                  className={'f-status-dot' + (session.identity ? ' f-status-dot--online' : '')}
                  aria-hidden="true"
                />
                {identityStatus}
              </span>
            </span>
          </a>
        </aside>

        <main className="f-main" id="main" tabIndex={-1}>
          {mainContent}
        </main>
      </div>

      <nav className="f-bottom-nav" aria-label="Mobile navigation">
        <a
          className="f-bottom-link"
          href="#explore"
          aria-current={view === 'explore' ? 'page' : undefined}
          onClick={(e) => {
            e.preventDefault()
            go('explore')
          }}
        >
          <Compass size={20} aria-hidden="true" />
          <span>Explore</span>
        </a>
        <a
          className="f-bottom-link"
          href="#upload"
          aria-current={view === 'upload' ? 'page' : undefined}
          onClick={(e) => {
            e.preventDefault()
            go('upload')
          }}
        >
          <UploadSimple size={20} aria-hidden="true" />
          <span>Upload</span>
        </a>
        <a
          className="f-bottom-link"
          href="#library"
          aria-current={view === 'library' ? 'page' : undefined}
          onClick={(e) => {
            e.preventDefault()
            go('library')
          }}
        >
          <Images size={20} aria-hidden="true" />
          <span>Uploads</span>
        </a>
        <a
          className="f-bottom-link"
          href="#settings"
          aria-current={view === 'settings' ? 'page' : undefined}
          onClick={(e) => {
            e.preventDefault()
            go('settings')
          }}
        >
          <GearSix size={20} aria-hidden="true" />
          <span>Settings</span>
        </a>
      </nav>

      {route.kind === 'social' && route.route.name === 'media' && (
        <ViewerPanel token={route.route.token} />
      )}
    </div>
    </UploadProvider>
  )
}
