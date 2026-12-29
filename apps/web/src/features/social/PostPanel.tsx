import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowUp,
  ArrowDown,
  BookmarkSimple,
  ChatCircle,
  PencilSimple,
  Trash,
  Flag,
  PaperPlaneTilt,
  ImageSquare,
} from '@phosphor-icons/react'
import { postRef, socialMediaContext, uploadPublicImage } from '@fimgur/core'
import { extractMentions } from '@fimgur/protocol'
import { mediaClient } from '../media/client.ts'
import { prepareBrowserImage } from '../media/image.ts'
import { ViewerPanel } from '../viewer/ViewerPanel.tsx'
import { Dialog, EmptyState, Toast } from '../ui/components.tsx'
import { IdentityName, LazyMedia, loadIdentityState } from './components.tsx'
import { useSession } from './session.tsx'
import {
  addCommentAuto,
  castVote,
  deleteSocialPost,
  editCommentAuto,
  loadBlocked,
  loadFollowing,
  loadModerators,
  moderationState,
  readAllComments,
  readCollectionPlain,
  readFollowState,
  readModerationAll,
  readOwnVote,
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
import { friendlySocialError, socialClient } from './transport.ts'
import type { ModerationSummary } from '@fimgur/protocol'
import type {
  CommentRecord,
  IdentityState,
  MediaItem,
  PostState,
} from './types.ts'

type Notice = { message: string; tone: 'success' | 'error' | 'info' }

function emptySummary(): ModerationSummary {
  return { labels: {}, reports: [], filters: [] }
}

export function PostPanel({ authorId, postId }: { authorId: string; postId: string }) {
  const session = useSession()
  const key = session.key
  const [post, setPost] = useState<PostState | null>(null)
  const [author, setAuthor] = useState<IdentityState | null>(null)
  const [comments, setComments] = useState<CommentRecord[]>([])
  const [summary, setSummary] = useState<ModerationSummary>(emptySummary)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refresh, setRefresh] = useState(0)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [viewing, setViewing] = useState<MediaItem | null>(null)
  const [viewingAttachment, setViewingAttachment] = useState<{ reference: Record<string, unknown>; authorId: string } | null>(null)
  const [ownVote, setOwnVote] = useState<-1 | 0 | 1>(0)
  const [tally, setTally] = useState<{ up: number; down: number; net: number; voters: number } | null>(null)
  const [tallyLoading, setTallyLoading] = useState(false)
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
  const [reporting, setReporting] = useState(false)
  const [reportReason, setReportReason] = useState('')
  const [commentText, setCommentText] = useState('')
  const [replyTo, setReplyTo] = useState<CommentRecord | null>(null)
  const [commentFile, setCommentFile] = useState<File | null>(null)
  const [commentOrder, setCommentOrder] = useState<'new' | 'old' | 'top' | 'best'>('new')
  const [commentVotes, setCommentVotes] = useState<Record<string, -1 | 0 | 1>>({})
  const [commentTallies, setCommentTallies] = useState<Record<string, { up: number; down: number; net: number; voters: number }>>({})
  const [editingComment, setEditingComment] = useState<string | null>(null)
  const [editCommentText, setEditCommentText] = useState('')
  const [postingComment, setPostingComment] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)

  const isOwn = key?.publicKeyHex === authorId
  const targetId = useMemo(() => voteTargetForPost({ authorId, postId }), [authorId, postId])

  useEffect(() => {
    let alive = true
    setLoading(true)
    setError('')
    ;(async () => {
      try {
        const social = socialClient()
        const state = (await social.readPost(authorId, postId)) as unknown as PostState | null
        if (!alive) return
        setPost(state)
        if (state) {
          setEditTitle(state.title)
          setEditDesc(state.description)
          setEditTags(state.tags.join(', '))
          setEditVisibility(state.visibility)
          setEditWarning(state.contentWarning ?? '')
        }
        setAuthor(await loadIdentityState(authorId))
        const records = await readAllComments(postId)
        if (!alive) return
        setComments(records)
        const providers = loadModerators()
        if (providers.length) {
          const mod = await readModerationAll(providers)
          if (alive) setSummary(mod.summary)
        } else if (alive) setSummary(emptySummary())
        const readerKey = session.key
        if (readerKey) {
          const vote = await readOwnVote(readerKey, targetId)
          if (alive) setOwnVote(vote?.value ?? 0)
          const marks = await readCollectionPlain(readerKey, readerKey.publicKeyHex, 'bookmarks').catch(() => null)
          if (alive)
            setBookmarked(
              Boolean(
                marks?.entries.some(
                  (e: any) => e?.postId === postId && e?.authorId === authorId,
                ),
              ),
            )
          const edges = await social.readSocialEdges(readerKey.publicKeyHex, 'user', authorId, 'mute').catch(() => [])
          if (alive) {
            const mine = (edges as any[]).filter((r) => r.targetId === authorId)
            mine.sort((a, b) => b.revision - a.revision)
            setMuted(Boolean(mine[0]?.active))
          }
          if (alive) setFollowing(await readFollowState(readerKey, authorId))
          if (alive) {
            setBlocked(loadBlocked().includes(authorId))
            const votes: Record<string, -1 | 0 | 1> = {}
            for (const c of records.slice(0, 30)) {
              const target = voteTargetForComment(postId, c)
              const v = await readOwnVote(readerKey, target)
              if (v) votes[target] = v.value
            }
            if (alive) setCommentVotes(votes)
          }
        } else {
          if (alive) {
            setOwnVote(0)
            setBookmarked(false)
            setFollowing(loadFollowing().includes(authorId))
          }
        }
      } catch (e) {
        if (alive) setError(friendlySocialError(e))
      } finally {
        if (alive) setLoading(false)
      }
    })()
    return () => {
      alive = false
    }
  }, [authorId, postId, targetId, refresh, session.key, session.status])

  const mod = useMemo(
    () => moderationState(summary, targetId),
    [summary, targetId],
  )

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

  async function votePost(value: 1 | -1) {
    if (!key) {
      setNotice({ message: 'Unlock an identity to vote.', tone: 'error' })
      return
    }
    await run(async () => {
      const next = ownVote === value ? 0 : value
      await castVote(key, targetId, next)
      setOwnVote(next)
      if (tally) {
        const nextTally = await readTally(targetId)
        setTally(nextTally)
      }
    }, ownVote === value ? 'Vote cleared.' : 'Vote signed and published.')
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
      await addCommentAuto(key, postId, {
        content: commentText.trim(),
        ...(replyTo ? { parentId: `${replyTo.authorId}:${replyTo.commentId}` } : {}),
        ...(attachment ? { attachment } : {}),
      })
      const warnings: string[] = []
      const ref = postRef(authorId, postId)
      if (authorId !== key.publicKeyHex) {
        if (!(await sendNotificationBestEffort(key, { recipientId: authorId, type: 'comment', targetId: ref })))
          warnings.push('post author notification')
      }
      if (replyTo && replyTo.authorId !== key.publicKeyHex) {
        if (!(await sendNotificationBestEffort(key, { recipientId: replyTo.authorId, type: 'reply', targetId: ref })))
          warnings.push('reply notification')
      }
      for (const handle of extractMentions(commentText)) {
        const resolved = await resolveHandleQuery(handle)
        if (resolved && resolved.owner !== key.publicKeyHex) {
          if (!(await sendNotificationBestEffort(key, { recipientId: resolved.owner, type: 'mention', targetId: ref })))
            warnings.push('@' + handle + ' notification')
        }
      }
      setCommentText('')
      setCommentFile(null)
      setReplyTo(null)
      if (fileInput.current) fileInput.current.value = ''
      setRefresh((n) => n + 1)
      setNotice({
        message: warnings.length
          ? `Comment published; could not deliver: ${warnings.join(', ')}.`
          : 'Comment published and notifications sent.',
        tone: warnings.length ? 'info' : 'success',
      })
    } catch (e) {
      setNotice({ message: friendlySocialError(e), tone: 'error' })
    } finally {
      setPostingComment(false)
    }
  }

  async function voteComment(comment: CommentRecord, value: 1 | -1) {
    if (!key) {
      setNotice({ message: 'Unlock an identity to vote.', tone: 'error' })
      return
    }
    const target = voteTargetForComment(postId, comment)
    await run(async () => {
      const current = commentVotes[target] ?? 0
      const next = current === value ? 0 : value
      await castVote(key, target, next)
      setCommentVotes((prev) => ({ ...prev, [target]: next }))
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
      <div className="f-page">
        <p className="f-hint" role="status">Reading post contract from Freenet…</p>
      </div>
    )
  }
  if (error) {
    return (
      <div className="f-page">
        <EmptyState
          icon={<Flag size={28} aria-hidden="true" />}
          title="Could not load this post"
          description={error}
          action={<button className="f-btn f-btn--primary" onClick={() => setRefresh((n) => n + 1)}>Retry</button>}
        />
      </div>
    )
  }
  if (!post) {
    return (
      <div className="f-page">
        <EmptyState
          icon={<ImageSquare size={28} aria-hidden="true" />}
          title="Post not found"
          description={'No post state exists for ' + authorId + ':' + postId + ' yet.'}
          action={<a className="f-btn f-btn--primary" href="#explore">Back to Explore</a>}
        />
      </div>
    )
  }
  const showGuard = (mod.hidden || mod.blur) && !revealed

  return (
    <div className="f-page">
      <article className="f-card f-post">
        <div className="f-row" style={{ justifyContent: 'space-between' }}>
          <div className="f-col">
            <h1 className="f-page-title">{post.status === 'deleted' ? 'Deleted post' : post.title || 'Untitled'}</h1>
            <p className="f-meta">
              <IdentityName id={post.authorId} /> · {shortTime(post.createdAt)} · {post.visibility}
              {post.status === 'deleted' ? ' · deleted' : ''} · rev {post.revision}
            </p>
          </div>
          <div className="f-actions">
            <a className="f-btn f-btn--secondary" href="#explore">Explore</a>
            <button className="f-btn f-btn--secondary" onClick={() => void loadTally()} disabled={tallyLoading}>
              {tallyLoading ? 'Loading tally…' : tally ? `▲ ${tally.up} · ▼ ${tally.down}` : 'Load vote tally'}
            </button>
          </div>
        </div>

        {post.status === 'deleted' ? (
          <p className="f-hint">This post was tombstoned on its contract. The media objects on Freenet remain immutable.</p>
        ) : (
          <>
            {post.contentWarning && (
              <p className="f-notice-warning">Content warning: {post.contentWarning}</p>
            )}
            {post.description && <p className="f-post-desc">{post.description}</p>}
            {mod.hidden || mod.blur || mod.warn ? (
              <div className="f-notice-warning">
                <p>
                  Moderation{mod.labels.length ? ` (${mod.labels.join(', ')})` : ''}:
                  {mod.hidden ? ' this post is hidden by a configured provider.' : mod.blur ? ' this post is marked blur.' : ' this post has a warning.'}
                </p>
                {!revealed && (
                  <button className="f-btn f-btn--secondary" onClick={() => setRevealed(true)}>
                    Show anyway
                  </button>
                )}
              </div>
            ) : null}
            {!showGuard && (
              <div className="f-post-media">
                {post.items.map((item) => (
                  <LazyMedia
                    key={item.id}
                    reference={item.reference}
                    context={socialMediaContext(post.authorId)}
                    alt={item.altText || item.caption || post.title || 'Post image'}
                    fit="contain"
                    onOpen={() => setViewing(item)}
                  />
                ))}
              </div>
            )}
            {post.tags.length > 0 && (
              <div className="f-row">
                {post.tags.map((tag) => (
                  <a key={tag} className="f-tag" href={'#/tag/' + tag}>#{tag}</a>
                ))}
              </div>
            )}
          </>
        )}

        <div className="f-actions">
          <button
            type="button"
            className={'f-btn' + (ownVote === 1 ? ' f-btn--primary' : ' f-btn--secondary')}
            aria-pressed={ownVote === 1}
            disabled={busy || post.status === 'deleted'}
            onClick={() => void votePost(1)}
          >
            <ArrowUp size={16} aria-hidden="true" /> Upvote
          </button>
          <button
            type="button"
            className={'f-btn' + (ownVote === -1 ? ' f-btn--primary' : ' f-btn--secondary')}
            aria-pressed={ownVote === -1}
            disabled={busy || post.status === 'deleted'}
            onClick={() => void votePost(-1)}
          >
            <ArrowDown size={16} aria-hidden="true" /> Downvote
          </button>
          <button
            type="button"
            className="f-btn f-btn--secondary"
            disabled={busy || !key || post.status === 'deleted'}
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
          {!isOwn && (
            <>
              <button
                type="button"
                className="f-btn f-btn--secondary"
                disabled={busy || !key}
                onClick={() =>
                  void run(async () => {
                    if (!key) throw Error('Unlock an identity to follow.')
                    await setFollow(key, authorId, !following)
                    setFollowing(!following)
                  }, following ? 'Unfollowed.' : 'Followed.')
                }
              >
                {following ? 'Following' : 'Follow'}
              </button>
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
            </>
          )}
          {isOwn && post.status !== 'deleted' && (
            <>
              <button type="button" className="f-btn f-btn--secondary" disabled={busy} onClick={() => setEditing((v) => !v)}>
                <PencilSimple size={16} aria-hidden="true" /> {editing ? 'Close editor' : 'Edit post'}
              </button>
              <button type="button" className="f-btn f-btn--danger" disabled={busy} onClick={() => setConfirmDelete(true)}>
                <Trash size={16} aria-hidden="true" /> Delete
              </button>
            </>
          )}
        </div>

        {reporting && (
          <form
            className="f-col"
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
              <span className="f-label">Report reason (sent to {loadModerators()[0] ?? 'your identity as provider'})</span>
              <textarea className="f-textarea" value={reportReason} onChange={(e) => setReportReason(e.target.value)} />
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
            className="f-col"
            onSubmit={(e) => {
              e.preventDefault()
              void saveEdit()
            }}
          >
            <label className="f-field">
              <span className="f-label">Title</span>
              <input className="f-input" value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
            </label>
            <label className="f-field">
              <span className="f-label">Description</span>
              <textarea className="f-textarea" value={editDesc} onChange={(e) => setEditDesc(e.target.value)} />
            </label>
            <div className="f-grid-2">
              <label className="f-field">
                <span className="f-label">Tags (comma separated)</span>
                <input className="f-input" value={editTags} onChange={(e) => setEditTags(e.target.value)} />
              </label>
              <label className="f-field">
                <span className="f-label">Visibility</span>
                <select className="f-select" value={editVisibility} onChange={(e) => setEditVisibility(e.target.value as any)}>
                  <option value="public">Public</option>
                  <option value="unlisted">Unlisted</option>
                </select>
              </label>
            </div>
            <label className="f-field">
              <span className="f-label">Content warning (optional)</span>
              <input className="f-input" value={editWarning} onChange={(e) => setEditWarning(e.target.value)} />
            </label>
            <div className="f-actions">
              <button className="f-btn f-btn--primary" disabled={busy}>Save changes</button>
            </div>
          </form>
        )}
      </article>

      <section className="f-card" aria-labelledby="comments-title">
        <div className="f-row" style={{ justifyContent: 'space-between' }}>
          <h2 id="comments-title" className="f-section-title">
            <ChatCircle size={18} aria-hidden="true" /> Comments ({comments.filter((c) => !c.deleted).length})
          </h2>
          <label className="f-row">
            <span className="f-label">Sort</span>
            <select
              className="f-select"
              style={{ width: 'auto' }}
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

        {orderedComments.length === 0 ? (
          <p className="f-hint">No comments yet. Comments are signed records in comment-page contracts.</p>
        ) : (
          <ul className="f-comment-list">
            {orderedComments.map((comment) => {
              const target = voteTargetForComment(postId, comment)
              const vote = commentVotes[target] ?? 0
              const score = commentTallies[target]
              const mine = key?.publicKeyHex === comment.authorId
              return (
                <li key={comment.authorId + '/' + comment.commentId} className="f-comment">
                  <div className="f-row" style={{ justifyContent: 'space-between' }}>
                    <span className="f-meta">
                      <IdentityName id={comment.authorId} /> · {shortTime(comment.createdAt)}
                      {comment.updatedAt ? ' · edited' : ''}
                      {comment.parentId ? ' · reply' : ''}
                    </span>
                    <div className="f-actions">
                      <button type="button" className="f-btn f-btn--ghost" disabled={!key || comment.deleted} onClick={() => void voteComment(comment, 1)} aria-pressed={vote === 1} aria-label="Upvote comment">
                        <ArrowUp size={14} aria-hidden="true" />
                      </button>
                      <button type="button" className="f-btn f-btn--ghost" disabled={!key || comment.deleted} onClick={() => void voteComment(comment, -1)} aria-pressed={vote === -1} aria-label="Downvote comment">
                        <ArrowDown size={14} aria-hidden="true" />
                      </button>
                      {score ? (
                        <span className="f-meta" title={`${score.up} up, ${score.down} down`}>{score.net}</span>
                      ) : (
                        <button type="button" className="f-btn f-btn--ghost" onClick={() => void loadCommentScore(comment)}>
                          Load score
                        </button>
                      )}
                      {!comment.deleted && (
                        <button type="button" className="f-btn f-btn--ghost" disabled={!key} onClick={() => setReplyTo(comment)}>
                          Reply
                        </button>
                      )}
                      {mine && !comment.deleted && (
                        <>
                          <button
                            type="button"
                            className="f-btn f-btn--ghost"
                            onClick={() => {
                              setEditingComment(comment.commentId)
                              setEditCommentText(comment.content)
                            }}
                          >
                            Edit
                          </button>
                          <button type="button" className="f-btn f-btn--ghost" onClick={() => void toggleCommentDeleted(comment, true)}>
                            Delete
                          </button>
                        </>
                      )}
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
                      <textarea className="f-textarea" value={editCommentText} onChange={(e) => setEditCommentText(e.target.value)} />
                      <div className="f-actions">
                        <button className="f-btn f-btn--primary" disabled={busy}>Save</button>
                        <button type="button" className="f-btn f-btn--secondary" onClick={() => setEditingComment(null)}>Cancel</button>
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
                        onOpen={() => setViewingAttachment({ reference: comment.attachment!, authorId: comment.authorId })}
                      />
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        )}

        {post.status !== 'deleted' && (
          <form
            className="f-col"
            onSubmit={(e) => {
              e.preventDefault()
              void submitComment()
            }}
          >
            {replyTo && (
              <p className="f-hint">
                Replying to <IdentityName id={replyTo.authorId} link={false} />{' '}
                <button type="button" className="f-btn f-btn--ghost" onClick={() => setReplyTo(null)}>Cancel reply</button>
              </p>
            )}
            <label className="f-field">
              <span className="f-label">Write a comment</span>
              <textarea className="f-textarea" value={commentText} onChange={(e) => setCommentText(e.target.value)} />
            </label>
            <div className="f-actions">
              <input
                ref={fileInput}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                hidden
                aria-label="Comment image attachment"
                onChange={(e) => setCommentFile(e.target.files?.[0] ?? null)}
              />
              <button type="button" className="f-btn f-btn--secondary" onClick={() => fileInput.current?.click()}>
                <ImageSquare size={16} aria-hidden="true" /> {commentFile ? 'Change image' : 'Attach image'}
              </button>
              {commentFile && <span className="f-meta">{commentFile.name}</span>}
              <button className="f-btn f-btn--primary" disabled={postingComment || busy || !key}>
                <PaperPlaneTilt size={16} aria-hidden="true" /> Publish comment
              </button>
            </div>
            {!key && <p className="f-hint">Unlock an identity in Settings to comment, vote and bookmark.</p>}
          </form>
        )}
      </section>

      {viewing && (
        <ViewerPanel
          reference={viewing.reference}
          context={socialMediaContext(post.authorId)}
          title={viewing.altText || viewing.caption || post.title}
          shareLink={location.href.split('#')[0] + '#/p/' + postRef(post.authorId, post.postId)}
          onClose={() => setViewing(null)}
        />
      )}
      {viewingAttachment && (
        <ViewerPanel
          reference={viewingAttachment.reference}
          context={socialMediaContext(viewingAttachment.authorId)}
          title="Comment attachment"
          shareLink={location.href.split('#')[0] + '#/p/' + postRef(post.authorId, post.postId)}
          onClose={() => setViewingAttachment(null)}
        />
      )}

      <Dialog
        open={confirmDelete}
        title="Delete this post?"
        onClose={() => setConfirmDelete(false)}
        footer={
          <>
            <button type="button" className="f-btn f-btn--secondary" onClick={() => setConfirmDelete(false)}>Cancel</button>
            <button type="button" className="f-btn f-btn--danger" disabled={busy} onClick={() => void removePost()}>Delete post</button>
          </>
        }
      >
        <p className="f-hint">
          This publishes a deleted state on the post contract and removes it from your discovery indexes. Images already copied on Freenet cannot be erased.
        </p>
      </Dialog>

      {notice && <Toast message={notice.message} tone={notice.tone} onDismiss={() => setNotice(null)} />}
    </div>
  )
}
