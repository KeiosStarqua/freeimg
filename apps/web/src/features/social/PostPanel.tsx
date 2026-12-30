import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  ArrowsClockwise,
  BookmarkSimple,
  ChatCircle,
  Eye,
  Folders,
  ImageSquare,
  PaperPlaneTilt,
  PencilSimple,
  Trash,
  Flag,
} from '@phosphor-icons/react'
import { imageId, postRef, socialMediaContext, uploadPublicImage } from '@freeimg/core'
import { ProtocolError, extractMentions, randomId } from '@freeimg/protocol'
import { mediaClient } from '../media/client.ts'
import { prepareBrowserImage } from '../media/image.ts'
import { ViewerPanel } from '../viewer/ViewerPanel.tsx'
import {
  ConfirmDialog,
  CopyButton,
  Dialog,
  EmptyState,
  Toast,
} from '../ui/components.tsx'
import {
  IdentityAvatar,
  IdentityName,
  LazyMedia,
} from './components.tsx'
import { useSession } from './session.tsx'
import {
  addToPublicCollection,
  castVote,
  deleteSocialPost,
  editCommentAuto,
  loadBlocked,
  loadFollowing,
  loadModerators,
  loadOwnCollections,
  moderationState,
  prepareCommentRecord,
  publishCommentRecordAuto,
  readAllComments,
  readCollectionPlain,
  readFollowState,
  readModerationAll,
  readTally,
  reportTarget,
  resolveHandleQuery,
  sendNotificationBestEffort,
  setBlock,
  setFollow,
  setMute,
  shortTime,
  sortedComments,
  toggleBookmark,
  updateSocialPost,
  voteTargetForComment,
  voteTargetForPost,
} from './store.ts'
import { friendlySocialError, mapFeedReads, withFreshSocial } from './transport.ts'
import {
  fetchViewCount,
  flushPendingViews,
  formatViewCount,
  recordPostView,
} from './views.ts'
import { loadPendingComments, removePendingComment, savePendingComment } from './vault.ts'
import type { ModerationSummary } from '@freeimg/protocol'
import type {
  CollectionSummary,
  CommentRecord,
  MediaItem,
  PostState,
  VoteRecord,
} from './types.ts'

type Notice = { message: string; tone: 'success' | 'error' | 'info' }
type Tally = { up: number; down: number; net: number; voters: number; complete: boolean }

function applyVoteDelta(t: Tally, prev: -1 | 0 | 1, next: -1 | 0 | 1): Tally {
  return {
    ...t,
    up: t.up + (next === 1 ? 1 : 0) - (prev === 1 ? 1 : 0),
    down: t.down + (next === -1 ? 1 : 0) - (prev === -1 ? 1 : 0),
    net: t.net + next - prev,
    voters: t.voters + (prev === 0 && next !== 0 ? 1 : prev !== 0 && next === 0 ? -1 : 0),
  }
}

function emptySummary(): ModerationSummary {
  return { labels: {}, reports: [], filters: [] }
}

export function PostPanel({ authorId, postId }: { authorId: string; postId: string }) {
  const session = useSession()
  const key = session.key
  const [post, setPost] = useState<PostState | null>(null)
  const [comments, setComments] = useState<CommentRecord[]>([])
  const [commentsLoaded, setCommentsLoaded] = useState(false)
  const [summary, setSummary] = useState<ModerationSummary>(emptySummary)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refresh, setRefresh] = useState(0)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [viewing, setViewing] = useState<MediaItem | null>(null)
  const [viewingAttachment, setViewingAttachment] = useState<{
    reference: Record<string, unknown>
    authorId: string
  } | null>(null)
  const [ownVote, setOwnVote] = useState<-1 | 0 | 1>(0)
  const [tally, setTally] = useState<Tally | null>(null)
  const [tallyLoading, setTallyLoading] = useState(false)
  const [viewCount, setViewCount] = useState<number | null>(null)
  const [bookmarked, setBookmarked] = useState(false)
  const [following, setFollowing] = useState(false)
  const [muted, setMuted] = useState(false)
  const [blocked, setBlocked] = useState(false)
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [editTitle, setEditTitle] = useState('')
  const [editDesc, setEditDesc] = useState('')
  const [editTags, setEditTags] = useState('')
  const [editVisibility, setEditVisibility] = useState<'public' | 'unlisted'>('public')
  const [editWarning, setEditWarning] = useState('')
  const [revealed, setRevealed] = useState(false)
  const [cwRevealed, setCwRevealed] = useState(false)
  const [reporting, setReporting] = useState(false)
  const [reportReason, setReportReason] = useState('')
  const [commentText, setCommentText] = useState('')
  const [replyTo, setReplyTo] = useState<CommentRecord | null>(null)
  const [commentFile, setCommentFile] = useState<File | null>(null)
  const [commentOrder, setCommentOrder] = useState<'new' | 'old' | 'top' | 'best'>('new')
  const [commentVotes, setCommentVotes] = useState<Record<string, -1 | 0 | 1>>({})
  const [commentTallies, setCommentTallies] = useState<Record<string, Tally>>({})
  const [editingComment, setEditingComment] = useState<string | null>(null)
  const [editCommentText, setEditCommentText] = useState('')
  const [postingComment, setPostingComment] = useState(false)
  const [pendingIds, setPendingIds] = useState<string[]>([])
  const [collectionsOpen, setCollectionsOpen] = useState(false)
  const [collectionList, setCollectionList] = useState<CollectionSummary[]>([])
  const [collectionMembership, setCollectionMembership] = useState<Record<string, boolean>>({})
  const [collectionsBusy, setCollectionsBusy] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const keyRef = useRef(key)
  keyRef.current = key
  const pendingRef = useRef<CommentRecord[]>([])
  const publishingRef = useRef<Set<string>>(new Set())
  const ownVoteRef = useRef<{ value: -1 | 0 | 1; revision: number }>({ value: 0, revision: 0 })
  const commentVoteRevRef = useRef<Record<string, number>>({})

  const commentKey = (c: CommentRecord) => c.authorId + '/' + c.commentId

  const isOwn = key?.publicKeyHex === authorId
  const targetId = useMemo(() => voteTargetForPost({ authorId, postId }), [authorId, postId])
  const postLink = useMemo(() => {
    const base = typeof location === 'undefined' ? '' : location.href.split('#')[0]
    return base + '#/p/' + authorId + ':' + postId
  }, [authorId, postId])

  async function notifyComment(record: CommentRecord, signKey: NonNullable<typeof key>): Promise<string[]> {
    const warnings: string[] = []
    const ref = postRef(authorId, postId)
    if (authorId !== signKey.publicKeyHex) {
      if (!(await sendNotificationBestEffort(signKey, { recipientId: authorId, type: 'comment', targetId: ref })))
        warnings.push('post author notification')
    }
    const parentAuthor = record.parentId ? record.parentId.split(':')[0] : ''
    if (parentAuthor && parentAuthor !== signKey.publicKeyHex) {
      if (!(await sendNotificationBestEffort(signKey, { recipientId: parentAuthor, type: 'reply', targetId: ref })))
        warnings.push('reply notification')
    }
    for (const handle of extractMentions(record.content)) {
      const resolved = await resolveHandleQuery(handle)
      if (resolved && resolved.owner !== signKey.publicKeyHex) {
        if (!(await sendNotificationBestEffort(signKey, { recipientId: resolved.owner, type: 'mention', targetId: ref })))
          warnings.push('@' + handle + ' notification')
      }
    }
    return warnings
  }

  async function publishPendingComment(
    record: CommentRecord,
    signKey: NonNullable<typeof key> | null,
    quietSuccess = false,
    pendingSave?: Promise<boolean>,
  ) {
    const id = commentKey(record)
    if (publishingRef.current.has(id)) return
    publishingRef.current.add(id)
    try {
      await publishCommentRecordAuto(
        postId,
        record,
        signKey && signKey.publicKeyHex === record.authorId ? signKey : undefined,
      )
      if (pendingSave) await pendingSave
      await removePendingComment(record.authorId, record.commentId)
      pendingRef.current = pendingRef.current.filter((r) => commentKey(r) !== id)
      setPendingIds((prev) => prev.filter((x) => x !== id))
      setComments((prev) => prev.map((c) => (commentKey(c) === id ? record : c)))
      const warnings =
        signKey && signKey.publicKeyHex === record.authorId ? await notifyComment(record, signKey) : []
      if (warnings.length)
        setNotice({
          message: `Comment posted; could not deliver: ${warnings.join(', ')}.`,
          tone: 'info',
        })
      else if (!quietSuccess) setNotice({ message: 'Comment published.', tone: 'success' })
    } catch (e) {
      const code = e instanceof ProtocolError ? e.code : ''
      if (code === 'INVALID' || code === 'TOO_LARGE') {
        if (pendingSave) await pendingSave
        await removePendingComment(record.authorId, record.commentId)
        pendingRef.current = pendingRef.current.filter((r) => commentKey(r) !== id)
        setPendingIds((prev) => prev.filter((x) => x !== id))
        setComments((prev) => prev.filter((c) => commentKey(c) !== id))
        setNotice({ message: friendlySocialError(e), tone: 'error' })
      } else {
        if (pendingSave) await pendingSave
        setPendingIds((prev) => (prev.includes(id) ? prev : [...prev, id]))
        setNotice({
          message: 'Comment saved on this device; it will retry when Freenet is reachable.',
          tone: 'info',
        })
      }
    } finally {
      publishingRef.current.delete(id)
    }
  }

  useEffect(() => {
    let alive = true
    setLoading(true)
    setError('')
    setRevealed(false)
    setCwRevealed(false)
    setComments([])
    setCommentsLoaded(false)
    pendingRef.current = []
    setPendingIds([])
    ;(async () => {
      try {
        const pendingPromise = loadPendingComments().catch(() => [])
        const state = (await withFreshSocial(
          (social) => social.readPost(authorId, postId),
          12_000,
        )) as unknown as PostState | null
        if (!alive) return
        setPost(state)
        setLoading(false)
        if (state) {
          setEditTitle(state.title)
          setEditDesc(state.description)
          setEditTags(state.tags.join(', '))
          setEditVisibility(state.visibility)
          setEditWarning(state.contentWarning ?? '')
        }
        let serverRecords: CommentRecord[] = []
        let pendingReady = false
        const overlay = (records: CommentRecord[]) => {
          const confirmed = new Set(records.map(commentKey))
          const stillPending = pendingRef.current.filter((r) => !confirmed.has(commentKey(r)))
          for (const r of pendingRef.current) {
            if (confirmed.has(commentKey(r))) void removePendingComment(r.authorId, r.commentId)
          }
          pendingRef.current = stillPending
          setPendingIds(stillPending.map(commentKey))
          return [...records, ...stillPending]
        }
        // Start the page read before waiting on the delegate so restored
        // pending comments and server comments appear together quickly.
        const commentsPromise = readAllComments(postId, (next) => {
          serverRecords = next
          if (alive && pendingReady) setComments(overlay(next))
        })
        const storedPending = (await pendingPromise).filter(
          (r) => r.postId === postId && typeof r.authorId === 'string' && typeof r.commentId === 'string',
        ) as unknown as CommentRecord[]
        if (!alive) return
        pendingRef.current = storedPending
        setPendingIds(storedPending.map(commentKey))
        pendingReady = true
        setComments(overlay(serverRecords))
        await commentsPromise
        if (!alive) return
        setCommentsLoaded(true)
        for (const record of pendingRef.current) void publishPendingComment(record, keyRef.current)
        const providers = loadModerators()
        if (providers.length) {
          const mod = await readModerationAll(providers)
          if (alive) setSummary(mod.summary)
        } else if (alive) setSummary(emptySummary())
      } catch (e) {
        if (alive) setError(friendlySocialError(e))
      } finally {
        if (alive) {
          setLoading(false)
          setCommentsLoaded(true)
        }
      }
    })()
    return () => {
      alive = false
    }
  }, [authorId, postId, refresh])

  useEffect(() => {
    const retry = () => {
      for (const record of pendingRef.current) void publishPendingComment(record, keyRef.current)
    }
    window.addEventListener('online', retry)
    return () => window.removeEventListener('online', retry)
  }, [postId])

  useEffect(() => {
    void flushPendingViews()
  }, [])

  useEffect(() => {
    if (!post || post.status === 'deleted') return
    recordPostView(targetId)
  }, [targetId, post?.status])

  useEffect(() => {
    let alive = true
    setViewCount(null)
    fetchViewCount(targetId).then((count) => {
      if (alive) setViewCount(count)
    })
    return () => {
      alive = false
    }
  }, [targetId, refresh])

  useEffect(() => {
    let alive = true
    ;(async () => {
      const readerKey = session.key
      if (readerKey) {
        const [bucket] = await mapFeedReads<string, VoteRecord[]>(
          [targetId],
          (s, target) => s.readVoteBucket(target, readerKey.publicKeyHex) as unknown as Promise<VoteRecord[]>,
          () => [],
          { timeoutMs: 1200, budgetMs: 1400 },
        )
        const mine = (bucket ?? []).filter((r) => r.voterId === readerKey.publicKeyHex)
        mine.sort((a, b) => b.revision - a.revision)
        if (alive) {
          ownVoteRef.current = { value: (mine[0]?.value ?? 0) as -1 | 0 | 1, revision: mine[0]?.revision ?? 0 }
          setOwnVote(ownVoteRef.current.value)
        }
        const marks = await readCollectionPlain(readerKey, readerKey.publicKeyHex, 'bookmarks').catch(() => null)
        if (alive)
          setBookmarked(
            Boolean(
              marks?.entries.some((e: any) => e?.postId === postId && e?.authorId === authorId),
            ),
          )
        const edges = await withFreshSocial(
          (social) => social.readSocialEdges(readerKey.publicKeyHex, 'user', authorId, 'mute'),
          1500,
        ).catch(() => [])
        if (alive) {
          const mine = (edges as any[]).filter((r) => r.targetId === authorId)
          mine.sort((a, b) => b.revision - a.revision)
          setMuted(Boolean(mine[0]?.active))
        }
        if (alive) setFollowing(await readFollowState(readerKey, authorId))
        if (alive) setBlocked(loadBlocked().includes(authorId))
      } else {
        if (alive) {
          ownVoteRef.current = { value: 0, revision: 0 }
          setOwnVote(0)
          setBookmarked(false)
          setFollowing(loadFollowing().includes(authorId))
        }
      }
    })()
    return () => {
      alive = false
    }
  }, [authorId, postId, targetId, refresh, session.key, session.status])

  useEffect(() => {
    const readerKey = session.key
    if (!readerKey) return
    let alive = true
    const targets = comments.slice(0, 30).map((c) => voteTargetForComment(postId, c))
    void (async () => {
      const buckets = await mapFeedReads<string, VoteRecord[]>(
        targets,
        (s, target) => s.readVoteBucket(target, readerKey.publicKeyHex) as unknown as Promise<VoteRecord[]>,
        () => [],
        { timeoutMs: 900, budgetMs: 1200 },
      )
      if (!alive) return
      const updates: Record<string, -1 | 0 | 1> = {}
      targets.forEach((target, i) => {
        const mine = (buckets[i] ?? []).filter((r) => r.voterId === readerKey.publicKeyHex)
        mine.sort((a, b) => b.revision - a.revision)
        const top = mine[0]
        if (!top) return
        if (top.revision > (commentVoteRevRef.current[target] ?? 0)) {
          commentVoteRevRef.current[target] = top.revision
          updates[target] = top.value
        }
      })
      if (Object.keys(updates).length) setCommentVotes((prev) => ({ ...prev, ...updates }))
    })()
    return () => {
      alive = false
    }
  }, [comments, postId, session.key])

  const mod = useMemo(() => moderationState(summary, targetId), [summary, targetId])

  async function run(action: () => Promise<void>, success?: string) {
    setBusy(true)
    try {
      await action()
      if (success) setNotice({ message: success, tone: 'success' })
    } catch (e) {
      setNotice({ message: friendlySocialError(e), tone: 'error' })
    } finally {
      setBusy(false)
    }
  }

  function votePost(value: 1 | -1) {
    if (!key) {
      setNotice({ message: 'Unlock an identity to vote.', tone: 'error' })
      return
    }
    const prevRef = { ...ownVoteRef.current }
    const prev = prevRef.value
    const nextValue = prev === value ? 0 : value
    const nextRevision = prevRef.revision + 1
    const create = prevRef.revision === 0
    const prevTally = tally
    ownVoteRef.current = { value: nextValue, revision: nextRevision }
    setOwnVote(nextValue)
    if (prevTally) setTally(applyVoteDelta(prevTally, prev, nextValue))
    void castVote(key, targetId, nextValue, nextRevision, { create }).then(
      () => {
        if (ownVoteRef.current.revision === nextRevision)
          setNotice({
            message: prev === value ? 'Vote cleared.' : 'Vote signed and published.',
            tone: 'success',
          })
      },
      (e) => {
        if (ownVoteRef.current.revision !== nextRevision) return
        ownVoteRef.current = prevRef
        setOwnVote(prev)
        if (prevTally) setTally(prevTally)
        setNotice({ message: friendlySocialError(e), tone: 'error' })
      },
    )
  }

  async function loadTally() {
    setTallyLoading(true)
    try {
      setTally(await readTally(targetId))
    } finally {
      setTallyLoading(false)
    }
  }

  async function saveEdit() {
    if (!post || !key) return
    await run(async () => {
      const tags = editTags
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean)
      const updated = await updateSocialPost(key, post, {
        title: editTitle.trim() || post.title,
        description: editDesc.trim(),
        tags,
        visibility: editVisibility,
        contentWarning: editWarning.trim() || undefined,
      })
      setPost(updated)
      setEditing(false)
      setRefresh((n) => n + 1)
    }, 'Post updated.')
  }

  async function removePost() {
    if (!post || !key) return
    await run(async () => {
      const updated = await deleteSocialPost(key, post)
      setPost(updated)
      setConfirmDelete(false)
    }, 'Post tombstoned on the post contract.')
  }

  async function submitComment() {
    if (!key) {
      setNotice({ message: 'Unlock an identity to comment.', tone: 'error' })
      return
    }
    if (!commentText.trim() && !commentFile) {
      setNotice({ message: 'Write a comment or attach an image.', tone: 'error' })
      return
    }
    const text = commentText.trim()
    const parent = replyTo ? `${replyTo.authorId}:${replyTo.commentId}` : undefined
    const commentId = randomId()
    setPostingComment(true)
    try {
      let attachment: Record<string, unknown> | undefined
      if (commentFile) {
        const image = await prepareBrowserImage(commentFile)
        const out = await uploadPublicImage(mediaClient(), image, {
          context: socialMediaContext(key.publicKeyHex),
        })
        attachment = out.reference
      }
      const record = prepareCommentRecord(key, postId, {
        commentId,
        content: text,
        ...(parent ? { parentId: parent } : {}),
        ...(attachment ? { attachment } : {}),
      })
      // Show the signed comment as posted immediately (local commit, River-style);
      // persistence and the network write run in the background.
      pendingRef.current = [
        ...pendingRef.current.filter((c) => commentKey(c) !== commentKey(record)),
        record,
      ]
      setComments((prev) => [
        ...prev.filter((c) => commentKey(c) !== commentKey(record)),
        record,
      ])
      setCommentText('')
      setCommentFile(null)
      setReplyTo(null)
      if (fileInput.current) fileInput.current.value = ''
      setPostingComment(false)
      const publishKey = key
      // Save the signed pending record and start the contract write in
      // parallel; confirm only once the pending record survives a reload.
      const savePromise = savePendingComment(record as unknown as Record<string, unknown>)
      void publishPendingComment(record, publishKey, true, savePromise)
      void savePromise.then((saved) => {
        setNotice(
          saved
            ? { message: 'Comment posted.', tone: 'success' }
            : {
                message: 'Comment posted, but this browser could not save it for retry.',
                tone: 'info',
              },
        )
      })
    } catch (e) {
      setNotice({ message: friendlySocialError(e), tone: 'error' })
      setPostingComment(false)
    }
  }

  function voteComment(comment: CommentRecord, value: 1 | -1) {
    if (!key) {
      setNotice({ message: 'Unlock an identity to vote.', tone: 'error' })
      return
    }
    const target = voteTargetForComment(postId, comment)
    const prevRev = commentVoteRevRef.current[target] ?? 0
    const prev = commentVotes[target] ?? 0
    const nextValue = prev === value ? 0 : value
    const nextRevision = prevRev + 1
    const create = prevRev === 0
    const prevTally = commentTallies[target]
    commentVoteRevRef.current[target] = nextRevision
    setCommentVotes((p) => ({ ...p, [target]: nextValue }))
    if (prevTally)
      setCommentTallies((p) => ({ ...p, [target]: applyVoteDelta(prevTally, prev, nextValue) }))
    void castVote(key, target, nextValue, nextRevision, { create }).catch((e) => {
      if (commentVoteRevRef.current[target] !== nextRevision) return
      setCommentVotes((p) => ({ ...p, [target]: prev }))
      if (prevTally) setCommentTallies((p) => ({ ...p, [target]: prevTally }))
      setNotice({ message: friendlySocialError(e), tone: 'error' })
    })
  }

  async function loadCommentScore(comment: CommentRecord) {
    const target = voteTargetForComment(postId, comment)
    const next = await readTally(target)
    setCommentTallies((prev) => ({ ...prev, [target]: next }))
  }

  async function toggleCommentDeleted(comment: CommentRecord, deleted: boolean) {
    if (!key) return
    await run(async () => {
      await editCommentAuto(key, postId, comment, deleted ? { deleted: true } : { content: editCommentText })
      setEditingComment(null)
      setEditCommentText('')
      setRefresh((n) => n + 1)
    }, deleted ? 'Comment tombstoned.' : 'Comment edited.')
  }

  async function openCollections() {
    if (!key) {
      setNotice({ message: 'Unlock an identity to save into collections.', tone: 'error' })
      return
    }
    const list = loadOwnCollections(key.publicKeyHex).filter((c) => c.visibility !== 'private')
    setCollectionList(list)
    setCollectionMembership({})
    setCollectionsOpen(true)
    setCollectionsBusy(true)
    try {
      const entries = await Promise.all(
        list.map(async (c) => {
          const plain = await readCollectionPlain(key, key.publicKeyHex, c.id).catch(() => null)
          return [c.id, Boolean(plain?.entries.some((e: any) => e?.postId === postId))] as const
        }),
      )
      setCollectionMembership(Object.fromEntries(entries))
    } finally {
      setCollectionsBusy(false)
    }
  }

  async function toggleInCollection(collectionId: string) {
    if (!key) return
    setCollectionsBusy(true)
    try {
      const result = await addToPublicCollection(key, collectionId, postId)
      setCollectionMembership((prev) => ({ ...prev, [collectionId]: result.added }))
      setNotice({
        message: result.added ? 'Post added to collection.' : 'Post removed from collection.',
        tone: 'success',
      })
    } catch (e) {
      setNotice({ message: friendlySocialError(e), tone: 'error' })
    } finally {
      setCollectionsBusy(false)
    }
  }

  const pendingSet = useMemo(() => new Set(pendingIds), [pendingIds])

  const orderedComments = useMemo(
    () =>
      sortedComments(comments, commentOrder, (c) => {
        const t = commentTallies[voteTargetForComment(postId, c)]
        return t ? t.net : 0
      }),
    [comments, commentOrder, commentTallies, postId],
  )

  if (loading) {
    return (
      <div className="f-page f-post-page">
        <div className="f-post-layout" aria-hidden="true">
          <div className="f-post-media-col">
            <div className="f-card f-skeleton-card f-post-media-card">
              <div className="f-skeleton f-skeleton-post-media" />
            </div>
          </div>
          <div className="f-post-side-col">
            <div className="f-card f-col">
              <div className="f-list-skeleton-row">
                <span className="f-skeleton f-skeleton-avatar" />
                <div className="f-col">
                  <div className="f-skeleton f-skeleton-line" style={{ width: '56%' }} />
                  <div className="f-skeleton f-skeleton-line f-skeleton-line--sm" style={{ width: '38%' }} />
                </div>
              </div>
              <div className="f-skeleton f-skeleton-line f-skeleton-line--title" style={{ width: '72%' }} />
              <div className="f-skeleton f-skeleton-line f-skeleton-line--sm" style={{ width: '92%' }} />
              <div className="f-skeleton f-skeleton-line f-skeleton-line--sm" style={{ width: '64%' }} />
            </div>
          </div>
          <div className="f-card f-comments f-col">
            <div className="f-skeleton f-skeleton-line" style={{ width: '26%' }} />
            <div className="f-skeleton f-skeleton-line f-skeleton-line--block" />
            <div className="f-skeleton f-skeleton-line f-skeleton-line--sm" style={{ width: '82%' }} />
          </div>
        </div>
      </div>
    )
  }
  if (error) {
    return (
      <div className="f-page f-post-page">
        <EmptyState
          icon={<Flag size={28} aria-hidden="true" />}
          title="Could not load this post"
          description={error}
          action={
            <button className="f-btn f-btn--primary" onClick={() => setRefresh((n) => n + 1)}>
              Retry
            </button>
          }
        />
      </div>
    )
  }
  if (!post) {
    return (
      <div className="f-page f-post-page">
        <EmptyState
          icon={<ImageSquare size={28} aria-hidden="true" />}
          title="Post not found"
          description={`No post state exists for ${authorId}:${postId} yet.`}
          action={<a className="f-btn f-btn--primary" href="#/explore">Back to Explore</a>}
        />
      </div>
    )
  }

  const modGuard = (mod.hidden || mod.blur) && !revealed
  const cwGuard = Boolean(post.contentWarning) && !cwRevealed && !revealed
  const showGuard = modGuard || cwGuard || post.status === 'deleted'
  const deleted = post.status === 'deleted'
  const activeComments = comments.filter((c) => !c.deleted).length
  const postDisplayTitle = deleted ? 'Deleted post' : imageId(post.postId)
  const mediaAlt = imageId(post.postId)

  return (
    <div className="f-page f-post-page">
      <div className="f-post-layout">
        <div className="f-post-media-col">
          <article className="f-card f-post-media-card" aria-label="Post media">
            {deleted ? (
              <div className="f-media-placeholder f-post-tombstone">
                <ImageSquare size={32} aria-hidden="true" />
                <span>This post was tombstoned on its contract. Its media objects on Freenet remain immutable.</span>
              </div>
            ) : modGuard || cwGuard ? (
              <div className="f-post-guard">
                <Flag size={28} aria-hidden="true" />
                <h2 className="f-section-title">
                  {modGuard ? 'Hidden by moderation' : 'Content warning'}
                </h2>
                {modGuard ? (
                  <p className="f-hint">
                    Moderation labels:{' '}
                    {mod.labels.length ? mod.labels.join(', ') : mod.blur ? 'blur' : 'hidden'}.
                  </p>
                ) : (
                  <p className="f-post-cw">{post.contentWarning}</p>
                )}
                <div className="f-actions f-actions--center">
                  <button
                    type="button"
                    className="f-btn f-btn--primary"
                    onClick={() => {
                      if (modGuard) setRevealed(true)
                      if (cwGuard) setCwRevealed(true)
                    }}
                  >
                    Show content
                  </button>
                </div>
              </div>
            ) : (
              <>
                {post.contentWarning && (
                  <p className="f-notice-warning">Content warning: {post.contentWarning}</p>
                )}
                {mod.hidden || mod.blur || mod.warn ? (
                  <div className="f-notice-warning" role="status">
                    Moderation{mod.labels.length ? ` (${mod.labels.join(', ')})` : ''}:
                    {mod.hidden
                      ? ' this post is hidden by a configured provider.'
                      : mod.blur
                        ? ' this post is marked blur.'
                        : ' this post has a warning.'}
                    {(mod.hidden || mod.blur) && (
                      <button
                        type="button"
                        className="f-btn f-btn--secondary f-btn--sm"
                        onClick={() => setRevealed(false)}
                      >
                        Hide again
                      </button>
                    )}
                  </div>
                ) : null}
                <div className="f-post-media">
                  {post.items.map((item) => (
                    <LazyMedia
                      key={item.id}
                      reference={item.reference}
                      context={socialMediaContext(post.authorId)}
                      alt={mediaAlt}
                      fit="contain"
                      full
                      onOpen={() => setViewing(item)}
                    />
                  ))}
                </div>
              </>
            )}
          </article>
        </div>

        <div className="f-post-side-col">
          <article className="f-card f-post-info" aria-labelledby="post-title">
            <div className="f-post-author-row">
              <IdentityAvatar identityId={post.authorId} size={44} />
              <div className="f-post-author-text">
                <IdentityName id={post.authorId} />
                <span className="f-meta">
                  {shortTime(post.createdAt)} · {post.visibility}
                  {deleted ? ' · deleted' : ''} · revision {post.revision}
                </span>
              </div>
              {!isOwn && (
                <button
                  type="button"
                  className="f-btn f-btn--secondary f-post-follow"
                  disabled={busy || !key}
                  aria-pressed={following}
                  onClick={() => {
                    if (!key) return
                    const next = !following
                    setFollowing(next)
                    void run(async () => {
                      try {
                        await setFollow(key, authorId, next)
                      } catch (e) {
                        setFollowing(!next)
                        throw e
                      }
                    }, next ? 'Followed.' : 'Unfollowed.')
                  }}
                >
                  {following ? 'Following' : 'Follow'}
                </button>
              )}
            </div>

            <h1 id="post-title" className="f-page-title f-post-title">
              {postDisplayTitle}
            </h1>
            {post.description && <p className="f-post-desc">{post.description}</p>}
            {post.tags.length > 0 && (
              <div className="f-row f-post-tags">
                {post.tags.map((tag) => (
                  <a key={tag} className="f-tag" href={'#/tag/' + tag}>
                    #{tag}
                  </a>
                ))}
              </div>
            )}

            {!deleted && (
              <div className="f-post-actions" role="group" aria-label="Post actions">
                <div className="f-vote-group" role="group" aria-label="Vote">
                  <button
                    type="button"
                    className="f-btn f-btn--secondary"
                    aria-pressed={ownVote === 1}
                    disabled={busy}
                    onClick={() => void votePost(1)}
                  >
                    <ArrowUp size={16} aria-hidden="true" /> Upvote
                  </button>
                  <button
                    type="button"
                    className="f-btn f-btn--secondary"
                    aria-pressed={ownVote === -1}
                    disabled={busy}
                    onClick={() => void votePost(-1)}
                  >
                    <ArrowDown size={16} aria-hidden="true" /> Downvote
                  </button>
                </div>
                <div className="f-post-action-row">
                  <button
                    type="button"
                    className="f-btn f-btn--secondary"
                    disabled={busy || !key}
                    aria-pressed={bookmarked}
                    onClick={() =>
                      void run(async () => {
                        if (!key) throw Error('Unlock an identity to bookmark.')
                        const now = await toggleBookmark(key, authorId, postId)
                        setBookmarked(now)
                      }, bookmarked ? 'Removed from private bookmarks.' : 'Saved to encrypted private bookmarks.')
                    }
                  >
                    <BookmarkSimple size={16} aria-hidden="true" /> {bookmarked ? 'Saved' : 'Bookmark'}
                  </button>
                  <button
                    type="button"
                    className="f-btn f-btn--secondary"
                    disabled={busy || !key}
                    onClick={() => void openCollections()}
                  >
                    <Folders size={16} aria-hidden="true" /> Collect
                  </button>
                  <CopyButton value={postLink} label="Copy link" copiedLabel="Copied link" />
                </div>
              </div>
            )}

            <div className="f-post-meta-row">
              <button
                type="button"
                className="f-btn f-btn--ghost f-btn--sm"
                onClick={() => void loadTally()}
                disabled={tallyLoading}
              >
                <ArrowsClockwise size={14} aria-hidden="true" />
                {tallyLoading ? (
                  'Loading tally…'
                ) : tally ? (
                  <>
                    <ArrowUp size={13} aria-hidden="true" /> {tally.up}
                    <ArrowDown size={13} aria-hidden="true" /> {tally.down} · {tally.voters} voter
                    {tally.voters === 1 ? '' : 's'}
                    {tally.complete ? '' : ' · partial'}
                  </>
                ) : (
                  'Load vote tally'
                )}
              </button>
              {viewCount !== null && (
                <span
                  className="f-meta f-post-views"
                  aria-label={`${viewCount} view${viewCount === 1 ? '' : 's'}`}
                >
                  <Eye size={14} aria-hidden="true" /> {formatViewCount(viewCount)} view
                  {viewCount === 1 ? '' : 's'}
                </span>
              )}
              {!tally ? (
                <span className="f-meta">Tallies are read from all vote shards, never estimated.</span>
              ) : !tally.complete ? (
                <span className="f-meta">Some vote shards timed out; load tally again for more.</span>
              ) : null}
            </div>

            {!isOwn && (
              <details className="f-more f-post-more">
                <summary>More author actions</summary>
                <div className="f-more-panel">
                  <button
                    type="button"
                    className="f-btn f-btn--secondary"
                    disabled={busy || !key}
                    onClick={() =>
                      void run(async () => {
                        if (!key) throw Error('Unlock an identity to mute.')
                        await setMute(key, authorId, !muted)
                        setMuted(!muted)
                      }, muted ? 'Unmuted.' : 'Muted.')
                    }
                  >
                    {muted ? 'Unmute' : 'Mute'}
                  </button>
                  <button
                    type="button"
                    className="f-btn f-btn--danger"
                    disabled={busy || !key}
                    onClick={() =>
                      void run(async () => {
                        if (!key) throw Error('Unlock an identity to block.')
                        await setBlock(key, authorId, !blocked)
                        setBlocked(!blocked)
                      }, blocked ? 'Unblocked.' : 'Blocked; their posts are hidden in feeds.')
                    }
                  >
                    {blocked ? 'Unblock' : 'Block'}
                  </button>
                  <button
                    type="button"
                    className="f-btn f-btn--secondary"
                    disabled={busy || !key}
                    onClick={() => setReporting((v) => !v)}
                  >
                    <Flag size={16} aria-hidden="true" /> Report
                  </button>
                </div>
              </details>
            )}
            {isOwn && !deleted && (
              <div className="f-actions f-post-own-actions">
                <button
                  type="button"
                  className="f-btn f-btn--secondary"
                  disabled={busy}
                  onClick={() => setEditing((v) => !v)}
                >
                  <PencilSimple size={16} aria-hidden="true" /> {editing ? 'Close editor' : 'Edit post'}
                </button>
                <button
                  type="button"
                  className="f-btn f-btn--danger"
                  disabled={busy}
                  onClick={() => setConfirmDelete(true)}
                >
                  <Trash size={16} aria-hidden="true" /> Delete
                </button>
              </div>
            )}

            {reporting && (
              <form
                className="f-col f-subpanel"
                onSubmit={(e) => {
                  e.preventDefault()
                  void run(async () => {
                    if (!key) throw Error('Unlock an identity to report.')
                    const provider = loadModerators()[0] ?? key.publicKeyHex
                    await reportTarget(key, provider, targetId, reportReason)
                    setReportReason('')
                    setReporting(false)
                  }, 'Signed report record published to the moderation provider.')
                }}
              >
                <label className="f-field">
                  <span className="f-label">
                    Report reason (sent to {loadModerators()[0] ?? 'your identity as provider'})
                  </span>
                  <textarea
                    className="f-textarea"
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                  />
                </label>
                <div className="f-actions">
                  <button className="f-btn f-btn--primary" disabled={busy}>
                    Publish report
                  </button>
                </div>
              </form>
            )}

            {editing && (
              <form
                className="f-col f-subpanel"
                onSubmit={(e) => {
                  e.preventDefault()
                  void saveEdit()
                }}
              >
                <label className="f-field">
                  <span className="f-label">Title</span>
                  <input
                    className="f-input"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                  />
                </label>
                <label className="f-field">
                  <span className="f-label">Description</span>
                  <textarea
                    className="f-textarea"
                    value={editDesc}
                    onChange={(e) => setEditDesc(e.target.value)}
                  />
                </label>
                <div className="f-grid-2">
                  <label className="f-field">
                    <span className="f-label">Tags (comma separated)</span>
                    <input
                      className="f-input"
                      value={editTags}
                      onChange={(e) => setEditTags(e.target.value)}
                    />
                  </label>
                  <label className="f-field">
                    <span className="f-label">Visibility</span>
                    <select
                      className="f-select"
                      value={editVisibility}
                      onChange={(e) => setEditVisibility(e.target.value as any)}
                    >
                      <option value="public">Public</option>
                      <option value="unlisted">Unlisted</option>
                    </select>
                  </label>
                </div>
                <label className="f-field">
                  <span className="f-label">Content warning (optional)</span>
                  <input
                    className="f-input"
                    value={editWarning}
                    onChange={(e) => setEditWarning(e.target.value)}
                  />
                </label>
                <div className="f-actions">
                  <button className="f-btn f-btn--primary" disabled={busy}>
                    Save changes
                  </button>
                </div>
              </form>
            )}
          </article>
        </div>

        <section className="f-card f-comments" aria-labelledby="comments-title">
          <div className="f-card-head f-card-head--row">
            <h2 id="comments-title" className="f-section-title">
              <ChatCircle size={18} aria-hidden="true" /> Comments ({activeComments})
            </h2>
            <label className="f-inline-field">
              <span className="f-label">Sort</span>
              <select
                className="f-select f-select--auto"
                value={commentOrder}
                onChange={(e) => setCommentOrder(e.target.value as any)}
              >
                <option value="new">Newest</option>
                <option value="old">Oldest</option>
                <option value="top">Top</option>
                <option value="best">Best</option>
              </select>
            </label>
          </div>

          {!deleted && (
            <form
              className="f-comment-form"
              onSubmit={(e) => {
                e.preventDefault()
                void submitComment()
              }}
            >
              {replyTo && (
                <p className="f-reply-note">
                  Replying to <IdentityName id={replyTo.authorId} link={false} />{' '}
                  <button
                    type="button"
                    className="f-btn f-btn--ghost f-btn--sm"
                    onClick={() => setReplyTo(null)}
                  >
                    Cancel reply
                  </button>
                </p>
              )}
              <label className="f-field">
                <span className="f-label">Write a comment</span>
                <textarea
                  className="f-textarea f-textarea--composer"
                  placeholder={key ? 'Share a thought…' : 'Unlock an identity to comment'}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                />
              </label>
              <div className="f-actions f-comment-actions--bar">
                <input
                  ref={fileInput}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  hidden
                  aria-label="Comment image attachment"
                  onChange={(e) => setCommentFile(e.target.files?.[0] ?? null)}
                />
                <button
                  type="button"
                  className="f-btn f-btn--secondary f-btn--sm"
                  onClick={() => fileInput.current?.click()}
                >
                  <ImageSquare size={16} aria-hidden="true" />{' '}
                  {commentFile ? 'Change image' : 'Attach image'}
                </button>
                {commentFile && <span className="f-meta">{commentFile.name}</span>}
                <button
                  className="f-btn f-btn--primary"
                  disabled={postingComment || busy || !key}
                  aria-busy={postingComment || undefined}
                >
                  <PaperPlaneTilt size={16} aria-hidden="true" />{' '}
                  {postingComment ? 'Publishing…' : 'Publish comment'}
                </button>
              </div>
              {!key && (
                <p className="f-hint">Unlock an identity in Settings to comment, vote and bookmark.</p>
              )}
            </form>
          )}

          {orderedComments.length === 0 ? (
            <p className="f-hint">
              {commentsLoaded
                ? 'No comments yet. Comments are signed records in comment-page contracts.'
                : 'Loading comments…'}
            </p>
          ) : (
            <ul className="f-comment-list">
              {orderedComments.map((comment) => {
                const target = voteTargetForComment(postId, comment)
                const vote = commentVotes[target] ?? 0
                const score = commentTallies[target]
                const mine = key?.publicKeyHex === comment.authorId
                const sending = pendingSet.has(comment.authorId + '/' + comment.commentId)
                const parentAuthor = comment.parentId ? comment.parentId.split(':')[0] : ''
                return (
                  <li
                    key={comment.authorId + '/' + comment.commentId}
                    className={'f-comment' + (comment.parentId ? ' f-comment--reply' : '')}
                  >
                    <IdentityAvatar identityId={comment.authorId} size={32} />
                    <div className="f-comment-main">
                      <div className="f-comment-head">
                        <div className="f-comment-meta">
                          <IdentityName id={comment.authorId} />
                          <span className="f-meta">
                            {shortTime(comment.createdAt)}
                            {sending ? ' · sending…' : comment.updatedAt ? ' · edited' : ''}
                            {parentAuthor ? ` · reply to ${parentAuthor.slice(0, 8)}…` : ''}
                          </span>
                        </div>
                        <div className="f-comment-vote" role="group" aria-label="Comment votes">
                          <button
                            type="button"
                            className="f-icon-action"
                            disabled={!key || comment.deleted || sending}
                            onClick={() => void voteComment(comment, 1)}
                            aria-pressed={vote === 1}
                            aria-label="Upvote comment"
                            title="Upvote comment"
                          >
                            <ArrowUp size={15} aria-hidden="true" />
                          </button>
                          {score ? (
                            <span
                              className="f-meta f-comment-score"
                              title={`${score.up} up, ${score.down} down`}
                            >
                              {score.net}
                            </span>
                          ) : (
                            <button
                              type="button"
                              className="f-btn f-btn--ghost f-btn--sm"
                              onClick={() => void loadCommentScore(comment)}
                            >
                              Score
                            </button>
                          )}
                          <button
                            type="button"
                            className="f-icon-action"
                            disabled={!key || comment.deleted || sending}
                            onClick={() => void voteComment(comment, -1)}
                            aria-pressed={vote === -1}
                            aria-label="Downvote comment"
                            title="Downvote comment"
                          >
                            <ArrowDown size={15} aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                      {comment.deleted ? (
                        <p className="f-hint">Comment deleted.</p>
                      ) : editingComment === comment.commentId ? (
                        <form
                          className="f-col"
                          onSubmit={(e) => {
                            e.preventDefault()
                            void run(async () => {
                              await editCommentAuto(key!, postId, comment, { content: editCommentText })
                              setEditingComment(null)
                              setRefresh((n) => n + 1)
                            }, 'Comment updated.')
                          }}
                        >
                          <textarea
                            className="f-textarea"
                            aria-label="Edit comment"
                            value={editCommentText}
                            onChange={(e) => setEditCommentText(e.target.value)}
                          />
                          <div className="f-actions">
                            <button className="f-btn f-btn--primary" disabled={busy}>
                              Save
                            </button>
                            <button
                              type="button"
                              className="f-btn f-btn--secondary"
                              onClick={() => setEditingComment(null)}
                            >
                              Cancel
                            </button>
                          </div>
                        </form>
                      ) : (
                        <p className="f-comment-text">{comment.content}</p>
                      )}
                      {comment.attachment && !comment.deleted && (
                        <div className="f-comment-attachment">
                          <LazyMedia
                            reference={comment.attachment}
                            context={socialMediaContext(comment.authorId)}
                            alt="Comment attachment"
                            fit="contain"
                            onOpen={() =>
                              setViewingAttachment({
                                reference: comment.attachment!,
                                authorId: comment.authorId,
                              })
                            }
                          />
                        </div>
                      )}
                      {!comment.deleted && !sending && (
                        <div className="f-comment-actions">
                          <button
                            type="button"
                            className="f-btn f-btn--ghost f-btn--sm"
                            disabled={!key}
                            onClick={() => setReplyTo(comment)}
                          >
                            Reply
                          </button>
                          {mine && (
                            <>
                              <button
                                type="button"
                                className="f-btn f-btn--ghost f-btn--sm"
                                onClick={() => {
                                  setEditingComment(comment.commentId)
                                  setEditCommentText(comment.content)
                                }}
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                className="f-btn f-btn--ghost f-btn--sm"
                                onClick={() => void toggleCommentDeleted(comment, true)}
                              >
                                Delete
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>

      {viewing && (
        <ViewerPanel
          reference={viewing.reference}
          context={socialMediaContext(post.authorId)}
          title={imageId(post.postId)}
          shareLink={postLink}
          onClose={() => setViewing(null)}
        />
      )}
      {viewingAttachment && (
        <ViewerPanel
          reference={viewingAttachment.reference}
          context={socialMediaContext(viewingAttachment.authorId)}
          title="Comment attachment"
          shareLink={postLink}
          onClose={() => setViewingAttachment(null)}
        />
      )}

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this post?"
        confirmLabel="Delete post"
        busy={busy}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => void removePost()}
      >
        <p className="f-hint">
          This publishes a deleted state on the post contract and removes it from your discovery
          indexes. Images already copied on Freenet cannot be erased.
        </p>
      </ConfirmDialog>

      <Dialog
        open={collectionsOpen}
        title="Save to collection"
        onClose={() => setCollectionsOpen(false)}
        footer={
          <>
            <a
              className="f-btn f-btn--secondary"
              href="#albums"
              onClick={() => setCollectionsOpen(false)}
            >
              Manage collections
            </a>
            <button
              type="button"
              className="f-btn f-btn--primary"
              onClick={() => setCollectionsOpen(false)}
            >
              Done
            </button>
          </>
        }
      >
        {collectionList.length === 0 ? (
          <p className="f-hint">
            You have no public or unlisted collections yet. Create one from Collections, then save this
            post there.
          </p>
        ) : (
          <ul className="f-list">
            {collectionList.map((c) => {
              const saved = Boolean(collectionMembership[c.id])
              return (
                <li key={c.id} className="f-collection-choice">
                  <div>
                    <strong>{c.name || c.id}</strong>
                    <span className="f-meta">{c.visibility}</span>
                  </div>
                  <button
                    type="button"
                    className={'f-btn f-btn--sm ' + (saved ? 'f-btn--secondary' : 'f-btn--primary')}
                    disabled={collectionsBusy}
                    aria-pressed={saved}
                    onClick={() => void toggleInCollection(c.id)}
                  >
                    {saved ? 'Remove' : 'Add'}
                  </button>
                </li>
              )
            })}
          </ul>
        )}
        {collectionsBusy && (
          <p className="f-hint" role="status">
            Reading collection contracts…
          </p>
        )}
      </Dialog>

      {notice && <Toast message={notice.message} tone={notice.tone} onDismiss={() => setNotice(null)} />}
    </div>
  )
}
