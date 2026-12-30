import { useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  ArrowsClockwise,
  BookmarkSimple,
  Camera,
  Cat,
  Compass,
  GameController,
  Leaf,
  MagnifyingGlass,
  Palette,
  ShieldWarning,
  Smiley,
  SquaresFour,
  TrendUp,
  UserCircle,
  Users,
  WarningCircle,
} from '@phosphor-icons/react'
import { parseFreeimgRoute, postRef } from '@freeimg/core'
import { EmptyState, CopyButton } from '../ui/components.tsx'
import { HistoryPanel } from '../history/HistoryPanel.tsx'
import {
  IdentityAvatar,
  IdentityBanner,
  IdentityName,
  PostGrid,
  PostGridSkeleton,
  loadIdentityState,
} from './components.tsx'
import { useSession } from './session.tsx'
import {
  collectDiscovery,
  collectPublicFeed,
  knownPublishers,
  loadBlocked,
  loadFeed,
  loadGlobalAuthorFeed,
  loadGlobalFeed,
  loadFollowing,
  loadFollowingFromNetwork,
  loadFollowingTags,
  loadModerators,
  mergeFeedItems,
  moderationState,
  readCollectionPlain,
  readCollectionState,
  readModerationAll,
  readRecentJournal,
  readFollowState,
  resolveHandleQuery,
  searchIndexFeed,
  setBlock,
  setFollow,
  setMute,
  setTagFollow,
  shortTime,
  voteTargetForPost,
  type FeedItem,
} from './store.ts'
import { friendlySocialError, mapFeedReads, withFreshSocial } from './transport.ts'
import type { IdentityState, JournalEntry, PostState } from './types.ts'

// Ephemeral guest keys change on every reload. Querying their discovery
// contract would always be a missing-contract lookup (seconds on Freenet).
function ownDiscoveryPublisher(session: ReturnType<typeof useSession>): string | undefined {
  return session.ephemeral ? undefined : session.key?.publicKeyHex
}

function useLoad<T>(loader: () => Promise<T>, deps: unknown[], initial: T) {
  const [data, setData] = useState<T>(initial)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [tick, setTick] = useState(0)
  useEffect(() => {
    let alive = true
    setLoading(true)
    setError('')
    loader()
      .then((value) => {
        if (alive) setData(value)
      })
      .catch((e) => {
        if (alive) setError(friendlySocialError(e))
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [...deps, tick])
  return { data, loading, error, refresh: () => setTick((t) => t + 1) }
}

async function moderateFeed(items: FeedItem[]): Promise<FeedItem[]> {
  const providers = loadModerators()
  if (!providers.length) return items
  const { summary } = await readModerationAll(providers)
  return items.filter((item) => !moderationState(summary, voteTargetForPost(item.post)).hidden)
}

const TOPICS = ['photography', 'art', 'anime', 'memes', 'gaming', 'nature'] as const

const TOPIC_CHIPS: { tag: string; label: string; icon: ReactNode }[] = [
  { tag: 'photography', label: 'Photography', icon: <Camera size={16} aria-hidden="true" /> },
  { tag: 'art', label: 'Art', icon: <Palette size={16} aria-hidden="true" /> },
  { tag: 'anime', label: 'Anime', icon: <Cat size={16} aria-hidden="true" /> },
  { tag: 'memes', label: 'Memes', icon: <Smiley size={16} aria-hidden="true" /> },
  { tag: 'gaming', label: 'Gaming', icon: <GameController size={16} aria-hidden="true" /> },
  { tag: 'nature', label: 'Nature', icon: <Leaf size={16} aria-hidden="true" /> },
]

function viewCountsFromEntries(
  entries: { authorId: string; postId: string; scoreEstimate: number }[],
): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const e of entries) {
    if (e.scoreEstimate > 0) counts[e.authorId + '/' + e.postId] = Math.round(e.scoreEstimate / 1000)
  }
  return counts
}

function FeedSkeleton() {
  return <PostGridSkeleton count={8} />
}

function FeedShell({
  title,
  subtitle,
  loading,
  error,
  onRefresh,
  children,
  extra,
}: {
  title: string
  subtitle: string
  loading?: boolean
  error?: string
  onRefresh?: () => void
  children: ReactNode
  extra?: ReactNode
}) {
  return (
    <section className="f-page" aria-labelledby="f-feed-title">
      <div className="f-page-head f-page-head--row">
        <div>
          <h1 id="f-feed-title" className="f-page-title">{title}</h1>
          <p className="f-page-sub">{subtitle}</p>
        </div>
        <div className="f-page-actions">
          {onRefresh && (
            <button
              type="button"
              className="f-btn f-btn--secondary"
              onClick={onRefresh}
              disabled={loading}
              aria-busy={loading || undefined}
            >
              <ArrowsClockwise size={18} aria-hidden="true" />
              <span>Refresh</span>
            </button>
          )}
        </div>
      </div>
      {extra}
      {error && (
        <div className="f-alert f-alert--error" role="alert">
          <WarningCircle size={20} aria-hidden="true" />
          <div>
            <p>{error}</p>
            {onRefresh && (
              <button type="button" className="f-btn f-btn--secondary f-btn--sm" onClick={onRefresh}>
                Try again
              </button>
            )}
          </div>
        </div>
      )}
      {loading ? <FeedSkeleton /> : children}
    </section>
  )
}

export function ExplorePanel() {
  const session = useSession()
  const ownId = ownDiscoveryPublisher(session)
  const publishers = useMemo(() => knownPublishers(ownId), [ownId])
  const [sort, setSort] = useState<'latest' | 'top' | 'popular'>('latest')
  const feed = useLoad(
    async () => {
      const load = async (
        readOptions: { timeoutMs: number; budgetMs: number } | undefined,
        days: number,
        now = Date.now(),
      ): Promise<{ items: FeedItem[]; counts: Record<string, number>; failed: number }> => {
        const stats = { failed: 0 }
        const primaryOptions = { ...readOptions, stats }
        // View counts are best-effort and must not block or fail the feed render.
        const countsPromise = collectDiscovery(publishers, 'top', 'popular', {
          timeoutMs: 600,
          budgetMs: 800,
        })
          .then(viewCountsFromEntries)
          .catch(() => ({}) as Record<string, number>)
        if (sort === 'popular') {
          const discovery = await loadFeed(publishers, 'top', 'popular', 36, primaryOptions)
          return {
            items: await moderateFeed(
              discovery.sort(
                (a, b) =>
                  b.entry.scoreEstimate - a.entry.scoreEstimate || b.post.createdAt - a.post.createdAt,
              ),
            ),
            counts: await countsPromise,
            failed: stats.failed,
          }
        }
        const [discovery, global] = await Promise.all([
          loadFeed(publishers, sort, 'all', 36, primaryOptions),
          loadGlobalFeed(48, days, primaryOptions, now),
        ])
        const merged = mergeFeedItems(discovery, global).sort((a, b) =>
          sort === 'top'
            ? b.entry.scoreEstimate - a.entry.scoreEstimate || b.post.createdAt - a.post.createdAt
            : b.post.createdAt - a.post.createdAt,
        )
        const primary = await moderateFeed(merged)
        const counts = await countsPromise
        if (primary.length || sort === 'latest') return { items: primary, counts, failed: stats.failed }
        const [fallbackDiscovery, fallbackGlobal] = await Promise.all([
          loadFeed(publishers, 'latest', 'all', 36, primaryOptions),
          loadGlobalFeed(48, days, primaryOptions, now),
        ])
        return {
          items: await moderateFeed(mergeFeedItems(fallbackDiscovery, fallbackGlobal)),
          counts,
          failed: stats.failed,
        }
      }
      // Today's shards are the ones that exist; waiting on yesterday's missing
      // shards before rendering made cold Explore loads take 8s+.
      const fast = await load({ timeoutMs: 1200, budgetMs: 1600 }, 1)
      if (fast.items.length) return fast
      // A fresh UTC day has no shards yet, so today's reads time out even while
      // yesterday's cached posts are available. Try yesterday regardless.
      const older = await load({ timeoutMs: 2500, budgetMs: 3000 }, 1, Date.now() - 86_400_000)
      if (older.items.length || (fast.failed === 0 && older.failed === 0)) return older
      // Cached GETs can queue behind node WASM compilation right after a
      // reload; give the retry enough room before declaring the feed failed.
      const slow = await load({ timeoutMs: 10_000, budgetMs: 12_000 }, 1)
      if (slow.items.length || slow.failed === 0) return slow
      throw Error('Could not load public posts from your Freenet node yet. Try again in a moment.')
    },
    [publishers.join(','), sort],
    { items: [] as FeedItem[], counts: {} as Record<string, number>, failed: 0 },
  )
  const posts = feed.data.items.map((f) => f.post)
  const viewCounts = feed.data.counts
  // A lead row gives the first screen an editorial rhythm; smaller feeds stay in the compact masonry.
  const leadCount = posts.length >= 6 ? 4 : 0
  const lead = leadCount ? posts.slice(0, leadCount) : []
  const rest = leadCount ? posts.slice(leadCount) : posts
  const initialLoading = feed.loading && posts.length === 0
  return (
    <section className="f-page f-explore" aria-labelledby="f-feed-title">
      <div className="f-explore-head">
        <div className="f-explore-top">
          <h1 id="f-feed-title" className="f-page-title">Explore</h1>
          <div className="f-explore-actions">
            <div className="f-segmented" role="group" aria-label="Sort posts">
              <button
                type="button"
                className="f-segment"
                aria-pressed={sort === 'latest'}
                onClick={() => setSort('latest')}
              >
                Latest
              </button>
              <button
                type="button"
                className="f-segment"
                aria-pressed={sort === 'top'}
                onClick={() => setSort('top')}
              >
                Top
              </button>
              <button
                type="button"
                className="f-segment"
                aria-pressed={sort === 'popular'}
                onClick={() => setSort('popular')}
              >
                Popular
              </button>
            </div>
            <button
              type="button"
              className="f-btn f-btn--secondary f-explore-refresh"
              onClick={feed.refresh}
              disabled={feed.loading}
              aria-busy={feed.loading || undefined}
              aria-label="Refresh feed"
              title="Refresh feed"
            >
              <ArrowsClockwise size={18} aria-hidden="true" />
              <span className="f-explore-refresh-label">Refresh</span>
            </button>
          </div>
        </div>
        <p className="f-page-sub">
          {sort === 'popular'
            ? 'Ranked by signed view counts from publisher popular indexes.'
            : 'Public posts from the global public feed, the publishers you follow and your own identity.'}
        </p>
      </div>
      <nav className="f-explore-topics" aria-label="Topics and feeds">
        <a className="f-chip f-explore-chip" href="#explore" aria-current="page">
          <SquaresFour size={16} aria-hidden="true" />
          <span>All</span>
        </a>
        {TOPIC_CHIPS.map((topic) => (
          <a key={topic.tag} className="f-chip f-explore-chip" data-topic={topic.tag} href={'#/tag/' + topic.tag}>
            {topic.icon}
            <span>{topic.label}</span>
          </a>
        ))}
        <span className="f-explore-chip-sep" aria-hidden="true" />
        <a className="f-chip f-explore-chip f-explore-chip--link" href="#/trending">
          <TrendUp size={16} aria-hidden="true" />
          <span>Trending</span>
        </a>
        <a className="f-chip f-explore-chip f-explore-chip--link" href="#/following">
          <Users size={16} aria-hidden="true" />
          <span>Following</span>
        </a>
      </nav>
      {feed.error && (
        <div className="f-alert f-alert--error" role="alert">
          <WarningCircle size={20} aria-hidden="true" />
          <div>
            <p>{feed.error}</p>
            <button type="button" className="f-btn f-btn--secondary f-btn--sm" onClick={feed.refresh}>
              Try again
            </button>
          </div>
        </div>
      )}
      {initialLoading ? (
        <PostGridSkeleton count={8} layout="masonry" />
      ) : posts.length ? (
        <div className="f-explore-feed" aria-busy={feed.loading || undefined}>
          {lead.length > 0 && <PostGrid posts={lead} layout="lead" viewCounts={viewCounts} />}
          {rest.length > 0 && <PostGrid posts={rest} layout="masonry" viewCounts={viewCounts} />}
        </div>
      ) : feed.error ? null : (
        <EmptyState
          icon={<Compass size={28} aria-hidden="true" />}
          title={sort === 'popular' ? 'No popular posts yet' : 'No public posts yet'}
          description={
            sort === 'popular'
              ? 'The popular bucket is published by an indexer from anonymous view receipts. Open posts to record views or add an indexer publisher in Settings.'
              : 'Publish a post to join the sharded global public feed, follow an identity, or add an indexer publisher in Settings. Discovery indexes are signed contract states, not a central server.'
          }
          action={
            <div className="f-actions f-actions--center">
              <a className="f-btn f-btn--primary" href="#upload">Upload a post</a>
              <a className="f-btn f-btn--secondary" href="#settings">Add a publisher</a>
            </div>
          }
        />
      )}
    </section>
  )
}

export function TrendingPanel() {
  const session = useSession()
  const ownId = ownDiscoveryPublisher(session)
  const publishers = useMemo(() => knownPublishers(ownId), [ownId, session.status])
  const feed = useLoad(
    async () => {
      const ranked = await moderateFeed(await loadFeed(publishers, 'trending', 'all', 60))
      if (ranked.length) return ranked
      const [discoveryLatest, global] = await Promise.all([
        loadFeed(publishers, 'latest', 'all', 60),
        loadGlobalFeed(60),
      ])
      const items = await moderateFeed(mergeFeedItems(discoveryLatest, global))
      const scores = new Map<string, number>()
      for (const entry of await collectDiscovery(publishers, 'latest', 'all')) {
        scores.set(`${entry.authorId}/${entry.postId}`, entry.scoreEstimate)
      }
      return items.sort((a, b) => {
        const sa = scores.get(`${a.post.authorId}/${a.post.postId}`) ?? 0
        const sb = scores.get(`${b.post.authorId}/${b.post.postId}`) ?? 0
        return sb - sa || b.post.createdAt - a.post.createdAt
      })
    },
    [publishers.join(','), session.status],
    [] as FeedItem[],
  )
  return (
    <FeedShell
      title="Trending"
      subtitle="Ranked by signed trending discovery indexes; falls back to score estimates in latest indexes when no indexer covers you."
      loading={feed.loading}
      error={feed.error}
      onRefresh={feed.refresh}
    >
      {feed.data.length ? (
        <PostGrid posts={feed.data.map((f) => f.post)} />
      ) : (
        <EmptyState
          icon={<TrendUp size={28} aria-hidden="true" />}
          title="Nothing to trend yet"
          description="Trending needs public discovery entries with score estimates from the publishers you follow."
          action={<a className="f-btn f-btn--primary" href="#/explore">Go to Explore</a>}
        />
      )}
    </FeedShell>
  )
}

export function FollowingPanel() {
  const session = useSession()
  const ownId = ownDiscoveryPublisher(session)
  const feed = useLoad(
    async () => {
      const lists = session.key
        ? await loadFollowingFromNetwork(session.key)
        : { users: loadFollowing(), tags: loadFollowingTags() }
      const publishers = knownPublishers(ownId)
      const userItems = await moderateFeed(await loadFeed(lists.users, 'latest', 'all'))
      const tagItems = (
        await Promise.all(
          lists.tags.map((tag) => loadFeed(publishers, 'tag', tag, 24).catch(() => [] as FeedItem[])),
        )
      ).flat()
      const merged = new Map<string, FeedItem>()
      for (const item of [...userItems, ...tagItems]) {
        const id = `${item.post.authorId}/${item.post.postId}`
        if (!merged.has(id)) merged.set(id, item)
      }
      return {
        items: [...merged.values()].sort((a, b) => b.post.createdAt - a.post.createdAt),
        users: lists.users,
        tags: lists.tags,
      }
    },
    [ownId, session.key, session.status],
    {
      items: [] as FeedItem[],
      users: loadFollowing(),
      tags: loadFollowingTags(),
    },
  )
  return (
    <FeedShell
      title="Following"
      subtitle="Public posts from identities and tags in your following list."
      loading={feed.loading}
      error={feed.error}
      onRefresh={feed.refresh}
      extra={
        feed.data.tags.length > 0 ? (
          <div className="f-chip-row" aria-label="Followed tags">
            {feed.data.tags.map((tag) => (
              <a key={tag} className="f-chip" href={'#/tag/' + tag}>
                #{tag}
              </a>
            ))}
          </div>
        ) : undefined
      }
    >
      {feed.data.items.length ? (
        <PostGrid posts={feed.data.items.map((f) => f.post)} />
      ) : (
        <EmptyState
          icon={<Users size={28} aria-hidden="true" />}
          title={
            feed.data.users.length || feed.data.tags.length
              ? 'No posts from followed identities or tags'
              : 'You are not following anyone yet'
          }
          description="Open a profile and press Follow, or follow a tag from a tag page; signed social-edge records drive this feed."
          action={<a className="f-btn f-btn--primary" href="#/explore">Find profiles</a>}
        />
      )}
    </FeedShell>
  )
}

export function TagPanel({ tag }: { tag: string }) {
  const session = useSession()
  const ownId = ownDiscoveryPublisher(session)
  const valid = /^[a-z0-9_-]{1,32}$/.test(tag)
  const publishers = useMemo(() => knownPublishers(ownId), [ownId, session.status])
  const [followingTag, setFollowingTag] = useState(false)
  const [notice, setNotice] = useState('')
  useEffect(() => {
    if (!session.key || !valid) {
      setFollowingTag(loadFollowingTags().includes(tag))
      return
    }
    let alive = true
    withFreshSocial(
      (social) => social.readSocialEdges(session.key!.publicKeyHex, 'tag', tag, 'follow'),
      1500,
    )
      .then((records) => {
        if (!alive) return
        const mine = (records as any[]).filter((r) => r.targetId === tag)
        mine.sort((a, b) => b.revision - a.revision)
        setFollowingTag(Boolean(mine[0]?.active))
      })
      .catch(() => {
        if (alive) setFollowingTag(loadFollowingTags().includes(tag))
      })
    return () => {
      alive = false
    }
  }, [tag, valid, session.key, session.status])
  const feed = useLoad(
    async () => {
      if (!valid) return []
      const [discovery, global] = await Promise.all([
        loadFeed(publishers, 'tag', tag),
        loadGlobalFeed(72),
      ])
      const tagged = global.filter((item) => item.post.tags.includes(tag))
      return moderateFeed(
        mergeFeedItems(discovery, tagged).sort((a, b) => b.post.createdAt - a.post.createdAt),
      )
    },
    [tag, valid, publishers.join(','), session.status],
    [] as FeedItem[],
  )
  return (
    <FeedShell
      title={'#' + tag}
      subtitle="Public posts carrying this tag in the publishers' tag discovery indexes."
      loading={feed.loading}
      error={valid ? feed.error : 'Tag must match [a-z0-9_-]{1,32}.'}
      onRefresh={feed.refresh}
      extra={
        <div className="f-row">
          <button
            type="button"
            className={'f-btn ' + (followingTag ? 'f-btn--secondary' : 'f-btn--primary')}
            aria-pressed={followingTag}
            disabled={!session.key || !valid}
            onClick={() => {
              if (!session.key) return
              setNotice('')
              const next = !followingTag
              setFollowingTag(next)
              setTagFollow(session.key, tag, next)
                .then(() => {
                  setNotice(next ? 'Tag followed with a signed social edge.' : 'Tag unfollowed.')
                })
                .catch((e) => {
                  setFollowingTag(!next)
                  setNotice(friendlySocialError(e))
                })
            }}
          >
            {followingTag ? 'Following tag' : 'Follow tag'}
          </button>
          {!session.key && <span className="f-hint">Unlock an identity to follow tags.</span>}
          {notice && (
            <span className="f-inline-note" role="status">
              {notice}
            </span>
          )}
        </div>
      }
    >
      {feed.data.length ? (
        <PostGrid posts={feed.data.map((f) => f.post)} />
      ) : (
        <EmptyState
          icon={<MagnifyingGlass size={28} aria-hidden="true" />}
          title="No posts under this tag"
          description="Tags are discovered from signed tag indexes published by the identity that created the post or an indexer publisher."
          action={<a className="f-btn f-btn--primary" href="#/explore">Back to Explore</a>}
        />
      )}
    </FeedShell>
  )
}

export function SearchPanel({ query }: { query: string }) {
  const session = useSession()
  const ownId = ownDiscoveryPublisher(session)
  const [text, setText] = useState(query)
  useEffect(() => setText(query), [query])
  const publishers = useMemo(() => knownPublishers(ownId), [ownId, session.status])
  const result = useLoad(
    async () => {
      const q = query.trim().toLowerCase()
      if (!q) return { items: [] as FeedItem[], handle: null as { owner: string; handle: string } | null }
      const [handle, indexed] = await Promise.all([
        resolveHandleQuery(q),
        searchIndexFeed(publishers, q, 80).catch(() => null),
      ])
      if (indexed) return { items: await moderateFeed(indexed), handle }
      const [discovery, global] = await Promise.all([
        loadFeed(publishers, 'latest', 'all', 80),
        loadGlobalFeed(80),
      ])
      const all = mergeFeedItems(discovery, global)
      const items = (await moderateFeed(all)).filter(({ post }) =>
        `${post.title}\n${post.description}\n${post.tags.join(' ')}`.toLowerCase().includes(q),
      )
      return { items, handle }
    },
    [query, publishers.join(','), session.status],
    { items: [] as FeedItem[], handle: null as { owner: string; handle: string } | null },
  )
  return (
    <FeedShell
      title="Search"
      subtitle="Search signed search indexes from your publishers (or scan their latest indexes), and resolve @handles."
      loading={result.loading}
      error={result.error}
      onRefresh={result.refresh}
      extra={
        <form
          className="f-search-inline"
          role="search"
          onSubmit={(e) => {
            e.preventDefault()
            const q = text.trim()
            location.hash = '#/search?q=' + encodeURIComponent(q)
          }}
        >
          <span className="f-search-icon" aria-hidden="true">
            <MagnifyingGlass size={18} />
          </span>
          <input
            className="f-input"
            type="search"
            placeholder="Search titles, tags, or @handle"
            aria-label="Search"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <button className="f-btn f-btn--primary" type="submit">Search</button>
        </form>
      }
    >
      {result.data.handle && (
        <section className="f-handle-card" aria-label="Resolved handle">
          <IdentityAvatar identityId={result.data.handle.owner} size={44} />
          <div className="f-handle-info">
            <p className="f-meta">Handle claim resolved</p>
            <p>
              <strong>@{result.data.handle.handle}</strong>{' '}
              <a href={'#/u/' + result.data.handle.owner}>View profile</a>
            </p>
          </div>
        </section>
      )}
      {result.data.items.length ? (
        <PostGrid posts={result.data.items.map((i) => i.post)} />
      ) : (
        <EmptyState
          icon={<MagnifyingGlass size={28} aria-hidden="true" />}
          title={query.trim() ? 'No matching posts' : 'Search Freeimg'}
          description="Search covers discovery indexes from publishers you follow plus your own identity. Try a title, a tag, or an @handle."
          action={
            !query.trim() ? (
              <div className="f-chip-row f-chip-row--center">
                {TOPICS.slice(0, 4).map((topic) => (
                  <a key={topic} className="f-chip" href={'#/tag/' + topic}>
                    #{topic}
                  </a>
                ))}
              </div>
            ) : undefined
          }
        />
      )}
    </FeedShell>
  )
}

function parseJournalPostId(entry: JournalEntry, authorId: string): string | null {
  if (!entry.target.startsWith(authorId + ':')) return null
  return entry.target.slice(authorId.length + 1) || null
}

export function LibraryPanel({
  version,
  onOpen,
}: {
  version: number
  onOpen: (token: string) => void
}) {
  const session = useSession()
  const ownId = session.key?.publicKeyHex
  const library = useLoad(
    async () => {
      if (!ownId) return { posts: [] as PostState[] }
      const [ownIndex, global, journal] = await Promise.all([
        session.ephemeral ? Promise.resolve<FeedItem[]>([]) : loadFeed([ownId], 'latest', 'all', 96),
        loadGlobalAuthorFeed(ownId, 96),
        readRecentJournal(ownId, 3).catch(() => [] as JournalEntry[]),
      ])
      const items = await moderateFeed(mergeFeedItems(ownIndex, global))
      const posts = new Map<string, PostState>()
      for (const item of items) posts.set(item.post.postId, item.post)
      await loadJournalPosts(ownId, journal, posts)
      return { posts: [...posts.values()].sort((a, b) => b.createdAt - a.createdAt) }
    },
    [ownId, session.status, version],
    { posts: [] as PostState[] },
  )

  return (
    <div className="f-page">
      <div className="f-page-head">
        <h1 className="f-page-title">My uploads</h1>
        <p className="f-page-sub">
          Posts published by your identity, plus upload references kept on this device.
        </p>
      </div>
      {library.error && (
        <div className="f-alert f-alert--error" role="alert">
          <WarningCircle size={20} aria-hidden="true" />
          <div>
            <p>{library.error}</p>
            <button type="button" className="f-btn f-btn--secondary f-btn--sm" onClick={library.refresh}>
              Try again
            </button>
          </div>
        </div>
      )}
      {library.loading ? (
        <PostGridSkeleton count={8} />
      ) : library.data.posts.length > 0 ? (
        <PostGrid posts={library.data.posts} />
      ) : (
        <HistoryPanel version={version} hideHeader label="My uploads" onOpen={onOpen} />
      )}
    </div>
  )
}

async function loadJournalPosts(authorId: string, journal: JournalEntry[], posts: Map<string, PostState>) {
  const missing = [
    ...new Set(
      journal
        .filter((entry) => entry.type === 'post.created' || entry.type === 'post.updated')
        .map((entry) => parseJournalPostId(entry, authorId))
        .filter((postId): postId is string => postId !== null && !posts.has(postId)),
    ),
  ]
  const states = await mapFeedReads(
    missing,
    async (social, postId) => (await social.readPost(authorId, postId)) as unknown as PostState | null,
    () => null,
    { timeoutMs: 1200, budgetMs: 1500 },
  )
  for (const state of states) {
    if (state && state.status === 'active' && state.visibility === 'public') posts.set(state.postId, state)
  }
}

export function ProfilePanel({ identityId }: { identityId: string }) {
  const session = useSession()
  const isSelf = session.key?.publicKeyHex === identityId
  const ownKeyPub = session.key?.publicKeyHex
  const profile = useLoad(
    async () => {
      const [identity, journal, ownIndex, global] = await Promise.all([
        loadIdentityState(identityId),
        readRecentJournal(identityId, 4),
        loadFeed([identityId], 'latest', 'all', 48),
        loadGlobalAuthorFeed(identityId, 96),
      ])
      const feedItems = await moderateFeed(mergeFeedItems(ownIndex, global))
      const posts = new Map<string, PostState>()
      for (const item of feedItems) posts.set(item.post.postId, item.post)
      await loadJournalPosts(identityId, journal, posts)
      return {
        identity,
        journal,
        posts: [...posts.values()].sort((a, b) => b.createdAt - a.createdAt),
      }
    },
    [identityId],
    { identity: null as IdentityState | null, journal: [] as JournalEntry[], posts: [] as PostState[] },
  )
  const [following, setFollowing] = useState(false)
  const [followBusy, setFollowBusy] = useState(false)
  const [muted, setMuted] = useState(false)
  const [blocked, setBlocked] = useState(false)
  const [notice, setNotice] = useState('')
  useEffect(() => {
    setNotice('')
  }, [identityId])
  useEffect(() => {
    if (!ownKeyPub) {
      setFollowing(loadFollowing().includes(identityId))
      setMuted(false)
      setBlocked(false)
      return
    }
    void readFollowState(session.key, identityId).then(setFollowing)
    setBlocked(loadBlocked().includes(identityId))
    void withFreshSocial(
      (social) => social.readSocialEdges(ownKeyPub, 'user', identityId, 'mute'),
      1500,
    )
      .then((records) => {
        const mine = (records as any[]).filter((r) => r.targetId === identityId)
        mine.sort((a, b) => b.revision - a.revision)
        setMuted(Boolean(mine[0]?.active))
      })
      .catch(() => setMuted(false))
  }, [identityId, ownKeyPub, session.key])
  const id = profile.data.identity
  async function act(fn: () => Promise<void>, done: string) {
    setNotice('')
    try {
      await fn()
      profile.refresh()
      setNotice(done)
    } catch (e) {
      setNotice(friendlySocialError(e))
    }
  }

  if (profile.loading) {
    return (
      <div className="f-page">
        <div className="f-profile-hero f-skeleton-card" aria-hidden="true">
          <div className="f-skeleton f-skeleton-banner" />
          <div className="f-profile-identity">
            <div className="f-skeleton f-skeleton-avatar" />
            <div className="f-col" style={{ flex: 1 }}>
              <div className="f-skeleton f-skeleton-line" style={{ width: '36%' }} />
              <div className="f-skeleton f-skeleton-line f-skeleton-line--sm" style={{ width: '24%' }} />
              <div className="f-skeleton f-skeleton-line f-skeleton-line--sm" style={{ width: '52%' }} />
            </div>
          </div>
        </div>
        <PostGridSkeleton count={8} />
      </div>
    )
  }

  return (
    <section className="f-page" aria-labelledby="profile-title">
      {profile.error && (
        <div className="f-alert f-alert--error" role="alert">
          <WarningCircle size={20} aria-hidden="true" />
          <div>
            <p>{profile.error}</p>
            <button type="button" className="f-btn f-btn--secondary f-btn--sm" onClick={profile.refresh}>
              Try again
            </button>
          </div>
        </div>
      )}
      {id ? (
        <>
          <div className="f-profile-hero">
            <IdentityBanner identityId={identityId} alt={`${id.displayName || id.username} banner`} />
            <div className="f-profile-identity">
              <IdentityAvatar
                identityId={identityId}
                size={96}
                link={false}
                className="f-profile-avatar"
              />
              <div className="f-profile-text">
                <h1 id="profile-title" className="f-page-title">
                  {id.displayName || '@' + id.username}
                </h1>
                <p className="f-profile-handle">
                  <strong>@{id.username}</strong>
                  <span className="f-meta"> · {identityId.slice(0, 12)}…</span>
                  <CopyButton value={identityId} label="Copy ID" copiedLabel="Copied" />
                </p>
                {id.bio && <p className="f-profile-bio">{id.bio}</p>}
                {id.links.length > 0 && (
                  <ul className="f-profile-links">
                    {id.links.map((link) => (
                      <li key={link}>
                        {/^https?:\/\//i.test(link) ? (
                          <a href={link} target="_blank" rel="noopener noreferrer">
                            {link}
                          </a>
                        ) : (
                          <span className="f-mono">{link}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="f-profile-actions">
                {isSelf ? (
                  <a className="f-btn f-btn--primary" href="#settings">Edit profile</a>
                ) : (
                  <>
                    <button
                      type="button"
                      className={'f-btn ' + (following ? 'f-btn--secondary' : 'f-btn--primary')}
                      aria-pressed={following}
                      disabled={!session.key || followBusy}
                      onClick={() => {
                        if (!session.key) return
                        const next = !following
                        setFollowing(next)
                        setNotice('')
                        setFollowBusy(true)
                        void setFollow(session.key, identityId, next)
                          .then(() => setNotice(next ? 'Followed.' : 'Unfollowed.'))
                          .catch((e) => {
                            setFollowing(!next)
                            setNotice(friendlySocialError(e))
                          })
                          .finally(() => setFollowBusy(false))
                      }}
                    >
                      {following ? 'Following' : 'Follow'}
                    </button>
                    <a className="f-btn f-btn--secondary" href={'#messages?to=' + identityId}>
                      Message
                    </a>
                    <details className="f-menu">
                      <summary className="f-btn f-btn--secondary">More</summary>
                      <div className="f-menu-panel">
                        <button
                          type="button"
                          className="f-menu-item"
                          disabled={!session.key}
                          onClick={() =>
                            act(async () => {
                              if (!session.key) throw Error('Unlock an identity to mute.')
                              await setMute(session.key, identityId, !muted)
                              setMuted(!muted)
                            }, muted ? 'Unmuted.' : 'Muted.')
                          }
                        >
                          {muted ? 'Unmute' : 'Mute'}
                        </button>
                        <button
                          type="button"
                          className="f-menu-item f-menu-item--danger"
                          disabled={!session.key}
                          onClick={() =>
                            act(async () => {
                              if (!session.key) throw Error('Unlock an identity to block.')
                              await setBlock(session.key, identityId, !blocked)
                              setBlocked(!blocked)
                            }, blocked ? 'Unblocked.' : 'Blocked; their posts are hidden in feeds.')
                          }
                        >
                          {blocked ? 'Unblock' : 'Block'}
                        </button>
                      </div>
                    </details>
                  </>
                )}
              </div>
            </div>
            {!isSelf && (!session.key || session.ephemeral) && (
              <p className="f-hint f-profile-note">
                You are using a guest identity. Save an identity in Settings to keep follows after reload.
              </p>
            )}
            {notice && (
              <p className="f-inline-note" role="status">
                {notice}
              </p>
            )}
          </div>

          <div className="f-section-head">
            <h2 className="f-section-title">Posts</h2>
            {profile.data.posts.length > 0 && (
              <span className="f-meta">{profile.data.posts.length} verified</span>
            )}
          </div>
          {profile.data.posts.length > 0 ? (
            <PostGrid posts={profile.data.posts} />
          ) : (
            <EmptyState
              icon={<UserCircle size={28} aria-hidden="true" />}
              title="No public posts yet"
              description="Public posts published by this identity appear here once they are readable from discovery indexes or the journal."
              action={isSelf ? <a className="f-btn f-btn--primary" href="#upload">Upload a post</a> : undefined}
            />
          )}

          {profile.data.journal.length > 0 && (
            <details className="f-card f-advanced">
              <summary>Activity log ({profile.data.journal.length})</summary>
              <ul className="f-list f-activity-list">
                {profile.data.journal.slice(0, 20).map((entry) => {
                  const postId = parseJournalPostId(entry, identityId)
                  return (
                    <li key={entry.eventId} className="f-row f-activity-row">
                      <span className="f-meta">{shortTime(entry.timestamp)}</span>
                      <span className="f-chip-label">{entry.type}</span>
                      {postId ? (
                        <a href={'#/p/' + postRef(identityId, postId)}>post {postId}</a>
                      ) : (
                        <span className="f-mono">{entry.target}</span>
                      )}
                    </li>
                  )
                })}
              </ul>
            </details>
          )}
        </>
      ) : profile.error ? null : (
        <EmptyState
          icon={<UserCircle size={28} aria-hidden="true" />}
          title="Identity not found"
          description="No identity state exists for this public key on the network yet."
          action={<a className="f-btn f-btn--primary" href="#/explore">Back to Explore</a>}
        />
      )}
    </section>
  )
}

export function CollectionPanel({ owner, collectionId }: { owner: string; collectionId: string }) {
  const session = useSession()
  const isOwn = session.key?.publicKeyHex === owner
  const result = useLoad(
    async () => {
      if (!isOwn) {
        const state = await readCollectionState(owner, collectionId)
        if (!state) return null
        const s = state as unknown as any
        if (s.visibility === 'private') throw Error('This collection is private; only its owner can decrypt it.')
        return {
          name: s.name as string,
          description: s.description as string | undefined,
          visibility: s.visibility as string,
          entries: s.entries as any[],
        }
      }
      const plain = await readCollectionPlain(session.key!, owner, collectionId)
      if (!plain) return null
      return {
        name: plain.name,
        description: plain.description,
        visibility: plain.visibility,
        entries: plain.entries,
      }
    },
    [owner, collectionId, session.key?.publicKeyHex, session.status],
    null as { name: string; description?: string; visibility: string; entries: any[] } | null,
  )
  const posts = useLoad(
    async () => {
      const data = result.data
      if (!data) return [] as PostState[]
      type Resolved = { postId: string; authorId: string; post: PostState | null }
      const items: { postId: string; authorId: string }[] = []
      for (const entry of data.entries.slice(0, 80)) {
        const postId = String(entry?.postId ?? '')
        if (!postId) continue
        items.push({
          postId,
          authorId: typeof entry?.authorId === 'string' ? entry.authorId : owner,
        })
      }
      const readOpts = { timeoutMs: 1200, budgetMs: 1500 }
      const resolved: Resolved[] = await mapFeedReads(
        items,
        async (social, item) => ({
          ...item,
          post: (await social.readPost(item.authorId, item.postId)) as unknown as PostState | null,
        }),
        (item) => ({ ...item, post: null }),
        readOpts,
      )
      const missing = resolved.filter((r) => !r.post)
      if (missing.length) {
        const [indexed, global] = await Promise.all([
          collectDiscovery(knownPublishers(ownDiscoveryPublisher(session)), 'latest', 'all'),
          collectPublicFeed(),
        ])
        const discovered = new Map<string, string>()
        for (const e of [...indexed, ...global]) discovered.set(e.postId, e.authorId)
        const retries = missing.flatMap((r) => {
          const other = discovered.get(r.postId)
          return other && other !== r.authorId ? [{ ...r, authorId: other }] : []
        })
        const retried = await mapFeedReads(
          retries,
          async (social, item) => ({
            ...item,
            post: (await social.readPost(item.authorId, item.postId)) as unknown as PostState | null,
          }),
          (item) => ({ ...item, post: null }),
          readOpts,
        )
        const byPost = new Map(retried.map((r) => [r.postId, r]))
        for (let i = 0; i < resolved.length; i++) {
          const retry = byPost.get(resolved[i].postId)
          if (retry?.post) resolved[i] = retry
        }
      }
      return resolved.flatMap((r) =>
        r.post && r.post.status === 'active' ? [r.post] : [],
      )
    },
    [result.data],
    [] as PostState[],
  )
  return (
    <section className="f-page" aria-labelledby="collection-title">
      <div className="f-page-head f-page-head--row">
        <div>
          <h1 id="collection-title" className="f-page-title">
            {result.data?.name || (collectionId === 'bookmarks' ? 'Bookmarks' : 'Collection')}
          </h1>
          <p className="f-page-sub">
            {result.data
              ? `${result.data.visibility} collection by `
              : 'A Freeimg social collection contract'}
            {result.data && <IdentityName id={owner} />}
          </p>
        </div>
        <div className="f-page-actions">
          <button
            type="button"
            className="f-btn f-btn--secondary"
            onClick={() => {
              result.refresh()
              posts.refresh()
            }}
            disabled={result.loading || posts.loading}
          >
            <ArrowsClockwise size={18} aria-hidden="true" />
            Refresh
          </button>
        </div>
      </div>
      {result.data?.description && <p className="f-hint">{result.data.description}</p>}
      {result.error && (
        <div className="f-alert f-alert--error" role="alert">
          <WarningCircle size={20} aria-hidden="true" />
          <p>{result.error}</p>
        </div>
      )}
      {result.loading ? (
        <PostGridSkeleton count={6} />
      ) : !result.data ? (
        <EmptyState
          icon={<ShieldWarning size={28} aria-hidden="true" />}
          title="Collection not found"
          description="No collection state exists at this contract key yet."
          action={<a className="f-btn f-btn--primary" href="#albums">Your collections</a>}
        />
      ) : posts.loading ? (
        <PostGridSkeleton count={6} />
      ) : posts.data.length ? (
        <PostGrid posts={posts.data} />
      ) : (
        <EmptyState
          icon={<BookmarkSimple size={28} aria-hidden="true" />}
          title="This collection is empty"
          description="Add posts from a post page or publish a collection from Collections."
          action={<a className="f-btn f-btn--primary" href="#/explore">Browse posts</a>}
        />
      )}
    </section>
  )
}

export function BookmarksPanel() {
  const session = useSession()
  if (!session.key) {
    return (
      <section className="f-page" aria-labelledby="bookmarks-title">
        <div className="f-page-head">
          <h1 id="bookmarks-title" className="f-page-title">Bookmarks</h1>
          <p className="f-page-sub">Encrypted private collection saved on this device's identity.</p>
        </div>
        <EmptyState
          icon={<BookmarkSimple size={28} aria-hidden="true" />}
          title="Unlock an identity to read bookmarks"
          description="Bookmarks are stored as an encrypted private collection only the owner key can decrypt."
          action={<a className="f-btn f-btn--primary" href="#settings">Open Settings</a>}
        />
      </section>
    )
  }
  return <CollectionPanel owner={session.key.publicKeyHex} collectionId="bookmarks" />
}

export function routeTitle(hash: string) {
  const route = parseFreeimgRoute(hash)
  return route?.name ?? 'freeimg'
}
