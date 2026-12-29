import { useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  ArrowsClockwise,
  Compass,
  MagnifyingGlass,
  ShieldWarning,
  TrendUp,
  UserCircle,
  Users,
} from '@phosphor-icons/react'
import { parseFimgurRoute, postRef } from '@fimgur/core'
import { EmptyState } from '../ui/components.tsx'
import { IdentityName, PostGrid, loadIdentityState } from './components.tsx'
import { useSession } from './session.tsx'
import {
  collectDiscovery,
  knownPublishers,
  loadBlocked,
  loadFeed,
  loadFollowing,
  loadFollowingTags,
  loadModerators,
  moderationState,
  readCollectionPlain,
  readModerationAll,
  readRecentJournal,
  readFollowState,
  resolveHandleQuery,
  setBlock,
  setFollow,
  setMute,
  setTagFollow,
  shortTime,
  voteTargetForPost,
  type FeedItem,
} from './store.ts'
import { friendlySocialError, socialClient } from './transport.ts'
import type { IdentityState, JournalEntry, PostState } from './types.ts'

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
    <section className="f-explore" aria-labelledby="f-feed-title">
      <div className="f-explore-head">
        <div className="f-page-head">
          <h1 id="f-feed-title" className="f-page-title">{title}</h1>
          <p className="f-page-sub">{subtitle}</p>
        </div>
        <div className="f-explore-controls">
          {onRefresh && (
            <button type="button" className="f-btn f-btn--secondary" onClick={onRefresh} disabled={loading}>
              <ArrowsClockwise size={18} aria-hidden="true" />
              Refresh
            </button>
          )}
        </div>
      </div>
      {extra}
      {error && <p className="f-error-text">{error}</p>}
      {loading ? <p className="f-hint" role="status">Reading contracts from Freenet…</p> : children}
    </section>
  )
}

export function ExplorePanel() {
  const session = useSession()
  const ownId = session.identity?.publicKey
  const publishers = useMemo(() => knownPublishers(ownId), [ownId, session.status])
  const feed = useLoad(async () => moderateFeed(await loadFeed(publishers, 'latest', 'all')), [publishers.join(','), session.status], [] as FeedItem[])
  return (
    <FeedShell
      title="Explore"
      subtitle="Public posts published to discovery indexes by the publishers you follow and your own identity."
      loading={feed.loading}
      error={feed.error}
      onRefresh={feed.refresh}
      extra={
        <div className="f-chip-row" role="group" aria-label="Topics">
          {TOPICS.map((topic) => (
            <a key={topic} className="f-chip" href={'#/tag/' + topic}>
              {topic}
            </a>
          ))}
          <a className="f-chip" href="#/trending">Trending</a>
          <a className="f-chip" href="#/following">Following</a>
        </div>
      }
    >
      {feed.data.length ? (
        <PostGrid posts={feed.data.map((f) => f.post)} />
      ) : (
        <EmptyState
          icon={<Compass size={28} aria-hidden="true" />}
          title="No public posts in your discovery indexes yet"
          description="Follow a publisher or publish a post with tags. Discovery indexes are signed contract states, not a central server."
          action={<a className="f-btn f-btn--primary" href="#upload">Upload a post</a>}
        />
      )}
    </FeedShell>
  )
}

export function TrendingPanel() {
  const session = useSession()
  const ownId = session.identity?.publicKey
  const publishers = useMemo(() => knownPublishers(ownId), [ownId, session.status])
  const feed = useLoad(
    async () => {
      const items = await moderateFeed(await loadFeed(publishers, 'latest', 'all', 60))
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
      subtitle="Ranked by the scoreEstimate field in signed discovery entries, then by recency."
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
          action={<a className="f-btn f-btn--primary" href="#explore">Go to Explore</a>}
        />
      )}
    </FeedShell>
  )
}

export function FollowingPanel() {
  const session = useSession()
  const following = useMemo(() => loadFollowing(), [session.status])
  const followingTags = useMemo(() => loadFollowingTags(), [session.status])
  const publishers = useMemo(
    () => knownPublishers(session.identity?.publicKey),
    [session.identity?.publicKey, session.status],
  )
  const feed = useLoad(
    async () => {
      const userItems = await moderateFeed(await loadFeed(following, 'latest', 'all'))
      const tagItems = (
        await Promise.all(followingTags.map((tag) => loadFeed(publishers, 'tag', tag, 24).catch(() => [] as FeedItem[])))
      ).flat()
      const merged = new Map<string, FeedItem>()
      for (const item of [...userItems, ...tagItems]) {
        const id = `${item.post.authorId}/${item.post.postId}`
        if (!merged.has(id)) merged.set(id, item)
      }
      return [...merged.values()].sort((a, b) => b.post.createdAt - a.post.createdAt)
    },
    [following.join(','), followingTags.join(','), publishers.join(','), session.status],
    [] as FeedItem[],
  )
  return (
    <FeedShell
      title="Following"
      subtitle="Public posts from identities and tags in your following list."
      loading={feed.loading}
      error={feed.error}
      onRefresh={feed.refresh}
    >
      {feed.data.length ? (
        <PostGrid posts={feed.data.map((f) => f.post)} />
      ) : (
        <EmptyState
          icon={<Users size={28} aria-hidden="true" />}
          title={following.length || followingTags.length ? 'No posts from followed identities or tags' : 'You are not following anyone yet'}
          description="Open a profile and press Follow, or follow a tag from a tag page; signed social-edge records drive this feed."
          action={<a className="f-btn f-btn--primary" href="#explore">Find profiles</a>}
        />
      )}
    </FeedShell>
  )
}

export function TagPanel({ tag }: { tag: string }) {
  const session = useSession()
  const ownId = session.identity?.publicKey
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
    socialClient()
      .readSocialEdges(session.key.publicKeyHex, 'tag', tag, 'follow')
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
    async () => (valid ? moderateFeed(await loadFeed(publishers, 'tag', tag)) : []),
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
            className="f-btn f-btn--secondary"
            disabled={!session.key || !valid}
            onClick={() => {
              if (!session.key) return
              setNotice('')
              setTagFollow(session.key, tag, !followingTag)
                .then(() => {
                  setFollowingTag(!followingTag)
                  setNotice(followingTag ? 'Tag unfollowed.' : 'Tag followed with a signed social edge.')
                })
                .catch((e) => setNotice(friendlySocialError(e)))
            }}
          >
            {followingTag ? 'Following tag' : 'Follow tag'}
          </button>
          {!session.key && <span className="f-hint">Unlock an identity to follow tags.</span>}
          {notice && <span className="f-hint" role="status">{notice}</span>}
        </div>
      }
    >
      {feed.data.length ? (
        <PostGrid posts={feed.data.map((f) => f.post)} />
      ) : (
        <EmptyState
          icon={<MagnifyingGlass size={28} aria-hidden="true" />}
          title="No posts under this tag"
          description="Tags are discovered from signed tag indexes published by the identity that created the post."
          action={<a className="f-btn f-btn--primary" href="#explore">Back to Explore</a>}
        />
      )}
    </FeedShell>
  )
}

export function SearchPanel({ query }: { query: string }) {
  const session = useSession()
  const ownId = session.identity?.publicKey
  const [text, setText] = useState(query)
  useEffect(() => setText(query), [query])
  const publishers = useMemo(() => knownPublishers(ownId), [ownId, session.status])
  const result = useLoad(
    async () => {
      const q = query.trim().toLowerCase()
      if (!q) return { items: [] as FeedItem[], handle: null as { owner: string; handle: string } | null }
      const handle = await resolveHandleQuery(q)
      const all = await loadFeed(publishers, 'latest', 'all', 80)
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
      subtitle="Search titles, descriptions and tags across public posts from your discovery publishers, or resolve @handles."
      loading={result.loading}
      error={result.error}
      onRefresh={result.refresh}
      extra={
        <form
          className="f-row"
          onSubmit={(e) => {
            e.preventDefault()
            const q = text.trim()
            location.hash = '#/search?q=' + encodeURIComponent(q)
          }}
        >
          <input
            className="f-input"
            style={{ maxWidth: '28rem' }}
            type="search"
            placeholder="Search titles, tags, or @handle"
            aria-label="Search"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <button className="f-btn f-btn--primary">Search</button>
        </form>
      }
    >
      {result.data.handle && (
        <section className="f-card">
          <p className="f-hint">Handle claim resolved</p>
          <p>
            <strong>@{result.data.handle.handle}</strong> →{' '}
            <a href={'#/u/' + result.data.handle.owner}>{result.data.handle.owner}</a>
          </p>
        </section>
      )}
      {result.data.items.length ? (
        <PostGrid posts={result.data.items.map((i) => i.post)} />
      ) : (
        <EmptyState
          icon={<MagnifyingGlass size={28} aria-hidden="true" />}
          title={query.trim() ? 'No matching posts' : 'Enter a search query'}
          description="Search covers discovery indexes from publishers you follow plus your own identity."
        />
      )}
    </FeedShell>
  )
}

function parseJournalPostId(entry: JournalEntry, authorId: string): string | null {
  if (!entry.target.startsWith(authorId + ':')) return null
  return entry.target.slice(authorId.length + 1) || null
}

export function ProfilePanel({ identityId }: { identityId: string }) {
  const session = useSession()
  const isSelf = session.identity?.publicKey === identityId
  const ownKeyPub = session.identity?.publicKey
  const profile = useLoad(
    async () => {
      const identity = await loadIdentityState(identityId)
      const journal = await readRecentJournal(identityId, 4)
      const feedItems = await moderateFeed(await loadFeed([identityId], 'latest', 'all', 48))
      const posts = new Map<string, PostState>()
      for (const item of feedItems) posts.set(item.post.postId, item.post)
      for (const entry of journal) {
        if (entry.type !== 'post.created' && entry.type !== 'post.updated') continue
        const postId = parseJournalPostId(entry, identityId)
        if (!postId || posts.has(postId)) continue
        try {
          const state = (await socialClient().readPost(identityId, postId)) as unknown as PostState | null
          if (state && state.status === 'active' && state.visibility === 'public') posts.set(postId, state)
        } catch {}
      }
      return {
        identity,
        journal,
        posts: [...posts.values()].sort((a, b) => b.createdAt - a.createdAt),
      }
    },
    [identityId, session.status],
    { identity: null as IdentityState | null, journal: [] as JournalEntry[], posts: [] as PostState[] },
  )
  const [following, setFollowing] = useState(false)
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
    void socialClient()
      .readSocialEdges(ownKeyPub, 'user', identityId, 'mute')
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
  return (
    <FeedShell
      title={id ? (id.displayName || '@' + id.username) : 'Profile'}
      subtitle={id ? '@' + id.username + ' · ' + identityId : identityId}
      loading={profile.loading}
      error={profile.error}
      onRefresh={profile.refresh}
    >
      {profile.data.identity ? (
        <section className="f-card">
          <div className="f-row" style={{ justifyContent: 'space-between' }}>
            <div className="f-col">
              <p className="f-meta">
                <IdentityName id={identityId} link={false} showId /> · revision {id!.revision} · epoch {id!.deviceEpoch}
              </p>
              {id!.bio && <p>{id!.bio}</p>}
              {id!.links.length > 0 && (
                <ul className="f-list">
                  {id!.links.map((link) => (
                    <li key={link}>
                      {/^https?:\/\//i.test(link) ? (
                        <a href={link} target="_blank" rel="noopener noreferrer">{link}</a>
                      ) : (
                        <span className="f-mono">{link}</span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="f-actions">
              {isSelf ? (
                <a className="f-btn f-btn--primary" href="#settings">Edit profile</a>
              ) : (
                <>
                  <button
                    type="button"
                    className="f-btn f-btn--primary"
                    disabled={!session.key}
                    onClick={() =>
                      act(async () => {
                        if (!session.key) throw Error('Unlock an identity to follow.')
                        await setFollow(session.key, identityId, !following)
                        setFollowing(!following)
                      }, following ? 'Unfollowed.' : 'Followed.')
                    }
                  >
                    {following ? 'Following' : 'Follow'}
                  </button>
                  <button
                    type="button"
                    className="f-btn f-btn--secondary"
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
                    className="f-btn f-btn--danger"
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
                  <a className="f-btn f-btn--secondary" href={'#messages?to=' + identityId}>Message</a>
                </>
              )}
            </div>
          </div>
          {!session.key && !isSelf && <p className="f-hint">Unlock an identity in Settings to follow, mute, block or message.</p>}
          {notice && <p className="f-hint" role="status">{notice}</p>}
        </section>
      ) : (
        !profile.loading && (
          <EmptyState
            icon={<UserCircle size={28} aria-hidden="true" />}
            title="Identity not found"
            description="No identity state exists for this public key on the network yet."
          />
        )
      )}
      {profile.data.posts.length > 0 && <PostGrid posts={profile.data.posts} />}
      {profile.data.journal.length > 0 && (
        <section className="f-card">
          <h2 className="f-section-title">Journal</h2>
          <ul className="f-list">
            {profile.data.journal.slice(0, 20).map((entry) => {
              const postId = parseJournalPostId(entry, identityId)
              return (
                <li key={entry.eventId} className="f-row">
                  <span className="f-meta">{shortTime(entry.timestamp)}</span>
                  <span>{entry.type}</span>
                  {postId ? (
                    <a href={'#/p/' + postRef(identityId, postId)}>post {postId}</a>
                  ) : (
                    <span className="f-mono">{entry.target}</span>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </FeedShell>
  )
}

export function CollectionPanel({ owner, collectionId }: { owner: string; collectionId: string }) {
  const session = useSession()
  const isOwn = session.key?.publicKeyHex === owner
  const result = useLoad(
    async () => {
      if (!isOwn) {
        const state = await socialClient().readCollection(owner, collectionId)
        if (!state) return null
        const s = state as unknown as any
        if (s.visibility === 'private') throw Error('This collection is private; only its owner can decrypt it.')
        return { name: s.name as string, description: s.description as string | undefined, visibility: s.visibility as string, entries: s.entries as any[] }
      }
      const plain = await readCollectionPlain(session.key!, owner, collectionId)
      if (!plain) return null
      return { name: plain.name, description: plain.description, visibility: plain.visibility, entries: plain.entries }
    },
    [owner, collectionId, session.key?.publicKeyHex, session.status],
    null as { name: string; description?: string; visibility: string; entries: any[] } | null,
  )
  const posts = useLoad(
    async () => {
      const data = result.data
      if (!data) return [] as PostState[]
      const social = socialClient()
      const out: PostState[] = []
      let discovered: Map<string, string> | null = null
      for (const entry of data.entries.slice(0, 80)) {
        const postId = String(entry?.postId ?? '')
        if (!postId) continue
        let authorId = typeof entry?.authorId === 'string' ? entry.authorId : owner
        let post = null
        try {
          post = await social.readPost(authorId, postId)
        } catch {}
        if (!post) {
          if (!discovered) {
            discovered = new Map()
            for (const e of await collectDiscovery(knownPublishers(session.identity?.publicKey), 'latest', 'all')) {
              discovered.set(e.postId, e.authorId)
            }
          }
          const other = discovered.get(postId)
          if (other && other !== authorId) {
            authorId = other
            try {
              post = await social.readPost(authorId, postId)
            } catch {}
          }
        }
        if (post) {
          const p = post as unknown as PostState
          if (p.status === 'active') out.push(p)
        }
      }
      return out
    },
    [result.data],
    [] as PostState[],
  )
  return (
    <FeedShell
      title={result.data?.name || 'Collection'}
      subtitle={
        result.data
          ? `${result.data.visibility} collection by ${owner}`
          : 'A Fimgur social collection contract'
      }
      loading={result.loading}
      error={result.error}
      onRefresh={result.refresh}
    >
      {result.data?.description && <p className="f-hint">{result.data.description}</p>}
      {!result.loading && !result.data ? (
        <EmptyState
          icon={<ShieldWarning size={28} aria-hidden="true" />}
          title="Collection not found"
          description="No collection state exists at this contract key yet."
        />
      ) : posts.loading ? (
        <p className="f-hint">Loading posts…</p>
      ) : posts.data.length ? (
        <PostGrid posts={posts.data} />
      ) : (
        <EmptyState
          icon={<ShieldWarning size={28} aria-hidden="true" />}
          title="This collection is empty"
          description="Add posts from a post page or publish a collection from Collections."
        />
      )}
    </FeedShell>
  )
}

export function BookmarksPanel() {
  const session = useSession()
  if (!session.key) {
    return (
      <FeedShell title="Bookmarks" subtitle="Encrypted private collection saved on this device's identity.">
        <EmptyState
          icon={<ShieldWarning size={28} aria-hidden="true" />}
          title="Unlock an identity to read bookmarks"
          description="Bookmarks are stored as an encrypted private collection only the owner key can decrypt."
          action={<a className="f-btn f-btn--primary" href="#settings">Open Settings</a>}
        />
      </FeedShell>
    )
  }
  return <CollectionPanel owner={session.key.publicKeyHex} collectionId="bookmarks" />
}

export function routeTitle(hash: string) {
  const route = parseFimgurRoute(hash)
  return route?.name ?? 'fimgur'
}
