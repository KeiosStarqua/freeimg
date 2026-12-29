// Core social command operations. Kept transport-agnostic so tests can inject
// an in-memory social client / media factory.
import {
  ProtocolError,
  buildCollectionState,
  discoveryEntryFromPost,
  journalSegment,
  normalizeTags,
  openPrivateCollection,
  paramsFor,
  randomId,
  resolveHandleClaim,
  sortComments,
  summarizeModeration,
  type FimgurSocial,
  type KeyPair,
} from '@fimgur/protocol'
import {
  parseFimgurRoute,
  postRef,
  socialMediaContext,
  uploadPublicImage,
} from '@fimgur/core'
import { imageDimensions } from './image.ts'

const AUTHOR_RE = /^[0-9a-f]{64}$/
const POST_ID_RE = /^[A-Za-z0-9_.:-]{1,64}$/
const HANDLE_RE = /^[a-z0-9_]{3,32}$/
const USERNAME_RE = /^[a-z0-9_.-]{1,32}$/
const TAG_RE = /^[a-z0-9_-]{1,32}$/
const TOKEN_RE = /^[A-Za-z0-9_.:-]{1,64}$/

export function isTooLarge(e: unknown): boolean {
  return (e instanceof ProtocolError && e.code === 'TOO_LARGE') || /TOO_LARGE/.test(String((e as any)?.message || ''))
}

export function monthSegment(offsetMonths = 0, page = 1): string {
  const now = new Date()
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offsetMonths, 1))
  return journalSegment(d, page)
}

export function recentSegments(months = 6): string[] {
  const out: string[] = []
  for (let i = 0; i < months; i++) out.push(monthSegment(i, 1))
  return out
}

export function parseTagsInput(input: unknown): string[] {
  if (Array.isArray(input)) return normalizeTags(input.map(String))
  if (typeof input !== 'string' || !input.trim()) return []
  return normalizeTags(input.split(',').map((t) => t.trim()).filter(Boolean))
}

export function parsePostRef(input: string, postIdArg?: string): { authorId: string; postId: string } {
  let authorId: string
  let postId: string
  if (postIdArg !== undefined) {
    authorId = input
    postId = postIdArg
  } else {
    const text = String(input || '').trim()
    let route = null
    try {
      route = parseFimgurRoute(text)
    } catch {}
    if (route?.name === 'post') {
      authorId = route.authorId
      postId = route.postId
    } else {
      const idx = text.indexOf(':')
      if (idx < 0) throw new Error('Expected <authorId>:<postId>')
      authorId = text.slice(0, idx)
      postId = text.slice(idx + 1)
    }
  }
  if (!AUTHOR_RE.test(authorId)) throw new Error('Invalid author id')
  if (!POST_ID_RE.test(postId)) throw new Error('Invalid post id')
  return { authorId, postId }
}

export function parseCommentRef(input: string): { authorId: string; commentId: string } {
  const text = String(input || '').trim()
  const idx = text.indexOf(':')
  if (idx < 0) throw new Error('Expected <authorId>:<commentId>')
  const authorId = text.slice(0, idx)
  const commentId = text.slice(idx + 1)
  if (!AUTHOR_RE.test(authorId)) throw new Error('Invalid comment author id')
  if (!POST_ID_RE.test(commentId)) throw new Error('Invalid comment id')
  return { authorId, commentId }
}

// ---- identity ----

export async function publishIdentityWithUsername(social: FimgurSocial, key: KeyPair, username: string) {
  if (!USERNAME_RE.test(username)) throw new Error('Invalid username (use [a-z0-9_.-]{1,32})')
  return social.publishIdentity(key, { username })
}

// ---- media/post ----

export async function uploadImageForSocial(
  fm: any,
  key: KeyPair,
  image: { name: string; mime: string; bytes: Uint8Array },
) {
  const dims = imageDimensions(image.bytes, image.mime)
  const out = await uploadPublicImage(
    fm,
    { name: image.name, mime: image.mime, bytes: image.bytes, width: dims.width, height: dims.height },
    { context: socialMediaContext(key.publicKeyHex) },
  )
  return { ...out, width: dims.width, height: dims.height }
}

export function discoveryParams(index: 'latest' | 'trending' | 'top' | 'tag' | 'search', publisher: string, bucket = 'all') {
  return paramsFor.discovery(index, publisher, bucket, '00')
}

export async function publishDiscoveryForPost(
  social: FimgurSocial,
  key: KeyPair,
  post: any,
  remove = false,
) {
  const specs: { index: 'latest' | 'tag'; bucket: string }[] = [{ index: 'latest', bucket: 'all' }]
  for (const tag of post.tags ?? []) specs.push({ index: 'tag', bucket: tag })
  for (const spec of specs) {
    const params = discoveryParams(spec.index, key.publicKeyHex, spec.bucket)
    let existing: any = null
    try {
      existing = await social.readDiscoveryIndex(params)
    } catch {
      existing = null
    }
    const prev = existing?.entries ?? []
    const without = prev.filter((e: any) => !(e.authorId === post.authorId && e.postId === post.postId))
    if (remove) {
      if (!existing) continue
      await social.publishDiscoveryIndex(key, params, {
        entries: without,
        revision: (existing.revision ?? 0) + 1,
      })
      continue
    }
    const old = prev.find((e: any) => e.authorId === post.authorId && e.postId === post.postId)
    const entry = discoveryEntryFromPost(post, old?.scoreEstimate ?? 0, post.items?.[0]?.reference)
    const entries = [...without, entry]
    await social.publishDiscoveryIndex(key, params, {
      entries,
      revision: (existing?.revision ?? 0) + 1,
    })
  }
}

export async function appendJournalSafe(social: FimgurSocial, key: KeyPair, type: string, target: string) {
  for (const page of [1, 2]) {
    try {
      await social.appendJournal(key, monthSegment(0, page), { type: type as any, target })
      return true
    } catch (e) {
      if (!isTooLarge(e)) return false
    }
  }
  return false
}

export async function createPost(
  social: FimgurSocial,
  key: KeyPair,
  input: {
    title?: string
    description?: string
    tags?: string[] | string
    items: any[]
    visibility?: 'public' | 'unlisted'
    contentWarning?: string
  },
) {
  const visibility = input.visibility ?? 'public'
  if (!['public', 'unlisted'].includes(visibility)) throw new Error('Invalid visibility (use public or unlisted)')
  const tags = parseTagsInput(input.tags)
  for (const tag of tags) if (!TAG_RE.test(tag)) throw new Error(`Invalid tag: ${tag}`)
  const result = await social.publishPost(key, {
    title: input.title ?? '',
    description: input.description ?? '',
    tags,
    items: input.items,
    visibility,
    ...(input.contentWarning !== undefined ? { contentWarning: input.contentWarning } : {}),
  })
  const state = result.state as any
  await appendJournalSafe(social, key, 'post.created', postRef(key.publicKeyHex, result.postId))
  await publishDiscoveryForPost(social, key, state)
  return { postId: result.postId, state }
}

export async function createImagePost(
  social: FimgurSocial,
  key: KeyPair,
  fm: any,
  input: {
    image: { name: string; mime: string; bytes: Uint8Array }
    title?: string
    description?: string
    tags?: string[] | string
    visibility?: 'public' | 'unlisted'
    contentWarning?: string
  },
) {
  const uploaded = await uploadImageForSocial(fm, key, input.image)
  const title = input.title ?? ''
  const kind = input.image.mime === 'image/gif' ? 'gif' : 'image'
  return createPost(social, key, {
    title,
    description: input.description,
    tags: input.tags,
    visibility: input.visibility,
    contentWarning: input.contentWarning,
    items: [
      {
        reference: uploaded.reference,
        kind,
        width: uploaded.width,
        height: uploaded.height,
        ...(title ? { altText: title } : {}),
      },
    ],
  })
}

export async function getPost(social: FimgurSocial, ref: string, postId?: string) {
  const parsed = parsePostRef(ref, postId)
  return social.readPost(parsed.authorId, parsed.postId)
}

export async function editPost(
  social: FimgurSocial,
  key: KeyPair,
  ref: string,
  changes: Record<string, any>,
) {
  const { authorId, postId } = parsePostRef(ref)
  if (authorId !== key.publicKeyHex) throw new Error('Cannot edit a post owned by another identity')
  const patch: any = {}
  if (changes.title !== undefined) patch.title = changes.title
  if (changes.description !== undefined) patch.description = changes.description
  if (changes.tags !== undefined) {
    const tags = parseTagsInput(changes.tags)
    for (const tag of tags) if (!TAG_RE.test(tag)) throw new Error(`Invalid tag: ${tag}`)
    patch.tags = tags
  }
  if (changes.visibility !== undefined) {
    if (!['public', 'unlisted'].includes(changes.visibility)) throw new Error('Invalid visibility (use public or unlisted)')
    patch.visibility = changes.visibility
  }
  if (changes.contentWarning !== undefined) patch.contentWarning = changes.contentWarning
  if (!Object.keys(patch).length) throw new Error('No changes provided')
  const result = await social.updatePost(key, postId, patch)
  const state = result.state as any
  await appendJournalSafe(social, key, 'post.updated', postRef(authorId, postId))
  await publishDiscoveryForPost(social, key, state, state.status === 'deleted')
  return state
}

export async function deletePost(social: FimgurSocial, key: KeyPair, ref: string) {
  const { authorId, postId } = parsePostRef(ref)
  if (authorId !== key.publicKeyHex) throw new Error('Cannot delete a post owned by another identity')
  const result = await social.deletePost(key, postId)
  const state = result.state as any
  await appendJournalSafe(social, key, 'post.deleted', postRef(authorId, postId))
  await publishDiscoveryForPost(social, key, state, true)
  return state
}

// ---- comments ----

export function commentSlot(n: number) {
  return { epoch: 0, shard: '00', segment: String(n).padStart(5, '0') }
}

export async function readAllComments(social: FimgurSocial, postId: string, pages = 5) {
  const merged = new Map<string, any>()
  for (let page = 1; page <= pages; page++) {
    let records: any[] = []
    try {
      records = (await social.readCommentPage(postId, commentSlot(page))) as any[]
    } catch {
      continue
    }
    for (const rec of records) {
      const key = `${rec.authorId}/${rec.commentId}`
      const prev = merged.get(key)
      if (!prev || rec.revision > prev.revision || (rec.revision === prev.revision && JSON.stringify(rec) > JSON.stringify(prev)))
        merged.set(key, rec)
    }
  }
  return [...merged.values()]
}

export async function listComments(social: FimgurSocial, postId: string, order: 'new' | 'old' | 'top' | 'best' = 'old') {
  const records = await readAllComments(social, postId)
  return sortComments(records, order) as any[]
}

export async function addCommentAuto(
  social: FimgurSocial,
  key: KeyPair,
  postId: string,
  input: { content: string; parentId?: string; attachment?: Record<string, unknown> },
) {
  let lastError: unknown
  for (let page = 1; page <= 8; page++) {
    try {
      const result = await social.addComment(key, postId, input, commentSlot(page))
      await appendJournalSafe(social, key, 'comment.created', postRef(key.publicKeyHex, postId))
      return result.record as any
    } catch (e) {
      lastError = e
      if (!isTooLarge(e)) throw e
    }
  }
  throw lastError
}

export async function editCommentAuto(
  social: FimgurSocial,
  key: KeyPair,
  postId: string,
  comment: { authorId: string; commentId: string },
  changes: { content?: string; deleted?: boolean },
) {
  for (let page = 1; page <= 5; page++) {
    let records: any[] = []
    try {
      records = (await social.readCommentPage(postId, commentSlot(page))) as any[]
    } catch {
      continue
    }
    if (records.some((r) => r.authorId === comment.authorId && r.commentId === comment.commentId)) {
      return social.editComment(key, postId, comment.commentId, changes, commentSlot(page))
    }
  }
  throw new Error('Comment page was not found; cannot edit this comment from here.')
}

export async function editCommentByRef(
  social: FimgurSocial,
  key: KeyPair,
  postRefInput: string,
  commentRef: string,
  changes: { content?: string; deleted?: boolean },
) {
  const { authorId, postId } = parsePostRef(postRefInput)
  const comment = parseCommentRef(commentRef)
  if (comment.authorId !== key.publicKeyHex) throw new Error('Cannot edit a comment owned by another identity')
  return editCommentAuto(social, key, postId, { authorId, commentId: comment.commentId }, changes)
}

// ---- votes ----

export function voteTargetForPost(authorId: string, postId: string): string {
  return postRef(authorId, postId)
}

export async function castVoteValue(
  social: FimgurSocial,
  key: KeyPair,
  postRefInput: string,
  value: -1 | 0 | 1,
) {
  const { authorId, postId } = parsePostRef(postRefInput)
  return social.castVote(key, voteTargetForPost(authorId, postId), value)
}

export async function readTallyForPost(social: FimgurSocial, postRefInput: string) {
  const { authorId, postId } = parsePostRef(postRefInput)
  return social.readVoteTally(voteTargetForPost(authorId, postId))
}

// ---- social graph ----

export async function setEdge(
  social: FimgurSocial,
  key: KeyPair,
  relation: 'follow' | 'mute' | 'block',
  targetType: 'user' | 'tag',
  targetId: string,
  active: boolean,
) {
  if (targetType === 'user') {
    if (!AUTHOR_RE.test(targetId)) throw new Error('Expected a 64-hex public key or resolved handle')
  } else if (!TAG_RE.test(targetId)) {
    throw new Error('Invalid tag')
  }
  const result = await social.setSocialEdge(key, { relation, targetType, targetId, active } as any)
  if (relation === 'follow' && targetType === 'user' && active && targetId !== key.publicKeyHex) {
    await sendNotificationBestEffort(social, key, targetId, 'follow', key.publicKeyHex)
  }
  return result
}

export async function readEdgeActive(
  social: FimgurSocial,
  userId: string,
  relation: 'follow' | 'mute' | 'block',
  targetType: 'user' | 'tag',
  targetId: string,
): Promise<boolean> {
  const records = (await social.readSocialEdges(userId, targetType, targetId, relation)) as any[]
  const mine = records.filter((r) => r.relation === relation && r.targetType === targetType && r.targetId === targetId)
  mine.sort((a, b) => (b.revision ?? 0) - (a.revision ?? 0))
  return mine[0]?.active ?? false
}

// ---- handles ----

export async function claimHandleOp(social: FimgurSocial, key: KeyPair, handle: string) {
  if (!HANDLE_RE.test(handle)) throw new Error('Invalid handle (use [a-z0-9_]{3,32})')
  const result = await social.claimHandle(handle, key)
  return result.record as any
}

export async function resolveHandleQuery(social: FimgurSocial, query: string) {
  const clean = String(query || '').trim().replace(/^@/, '')
  if (!/^[a-z0-9_]{3,32}(?:~[0-9a-f]{4})?$/.test(clean)) throw new Error('Invalid handle query')
  const name = clean.includes('~') ? clean.slice(0, clean.indexOf('~')) : clean
  const state = (await social.read(paramsFor.handle(name))) as any
  if (!state) return null
  const claim = resolveHandleClaim(state.records as any[], clean) as any
  if (!claim?.owner) return null
  return {
    handle: claim.handle,
    owner: claim.owner,
    revision: claim.revision,
    key: `${claim.handle}~${String(claim.owner).slice(0, 4)}`,
  }
}

export async function resolveRecipient(social: FimgurSocial, input: string): Promise<string> {
  const ref = String(input || '').trim()
  if (AUTHOR_RE.test(ref)) return ref
  const cleaned = ref.replace(/^@/, '')
  if (/^[a-z0-9_]{3,32}(?:~[0-9a-f]{4})?$/.test(cleaned)) {
    const claim = await resolveHandleQuery(social, cleaned)
    if (claim) return claim.owner
  }
  throw new Error(`Unknown recipient: ${input} (expected a 64-hex public key or @handle)`)
}

// ---- collections ----

export async function readCollectionPlain(
  social: FimgurSocial,
  key: KeyPair,
  owner: string,
  collectionId: string,
) {
  const state = (await social.readCollection(owner, collectionId)) as any
  if (!state) return null
  if (state.visibility === 'private') {
    if (key.publicKeyHex !== owner) throw new Error('This private collection belongs to another identity.')
    const plain = openPrivateCollection(key.secretKey, owner, collectionId, state.encrypted)
    return {
      state,
      name: plain.name,
      description: plain.description,
      visibility: state.visibility,
      entries: plain.entries,
    }
  }
  return {
    state,
    name: state.name,
    description: state.description,
    visibility: state.visibility,
    entries: state.entries,
  }
}

export async function saveCollectionPlain(
  social: FimgurSocial,
  key: KeyPair,
  collectionId: string,
  input: { name: string; description?: string; visibility: 'public' | 'unlisted' | 'private'; entries: any[] },
  previousRevision = 0,
  recordJournal = true,
) {
  if (!TOKEN_RE.test(collectionId)) throw new Error('Invalid collection id')
  const params = paramsFor.collection(key.publicKeyHex, collectionId)
  const state = buildCollectionState(
    params,
    {
      name: input.name,
      ...(input.description !== undefined ? { description: input.description } : {}),
      visibility: input.visibility,
      entries: input.entries,
      revision: previousRevision + 1,
    } as any,
    key,
  )
  await social.putDocument(params, state)
  if (recordJournal) {
    await appendJournalSafe(social, key, 'collection.updated', postRef(key.publicKeyHex, collectionId))
  }
  return state as any
}

export async function createCollection(
  social: FimgurSocial,
  key: KeyPair,
  input: { name: string; visibility?: 'public' | 'unlisted' | 'private'; id?: string; description?: string },
) {
  const visibility = input.visibility ?? 'public'
  if (!['public', 'unlisted', 'private'].includes(visibility)) throw new Error('Invalid visibility')
  if (!input.name || input.name.length > 128) throw new Error('Collection name is required (max 128 chars)')
  if (input.id !== undefined && !TOKEN_RE.test(input.id)) throw new Error('Invalid collection id')
  const id = input.id ?? randomId(8)
  const state = await saveCollectionPlain(
    social,
    key,
    id,
    {
      name: input.name,
      description: input.description,
      visibility: visibility as any,
      entries: [],
    },
    0,
    true,
  )
  return { id, ref: postRef(key.publicKeyHex, id), state }
}

export async function listCollections(social: FimgurSocial, key: KeyPair, ids: string[]) {
  const out: any[] = []
  for (const id of [...new Set(ids)]) {
    try {
      const plain = await readCollectionPlain(social, key, key.publicKeyHex, id)
      if (!plain) continue
      out.push({
        id,
        ref: postRef(key.publicKeyHex, id),
        name: plain.name,
        description: plain.description,
        visibility: plain.visibility,
        entries: plain.entries,
        revision: plain.state.revision,
      })
    } catch {}
  }
  return out
}

export async function toggleBookmark(
  social: FimgurSocial,
  key: KeyPair,
  authorId: string,
  postId: string,
): Promise<boolean> {
  parsePostRef(`${authorId}:${postId}`)
  const existing = await readCollectionPlain(social, key, key.publicKeyHex, 'bookmarks').catch(() => null)
  const entries = (existing?.entries ?? []) as any[]
  const present = entries.some((e: any) => e?.postId === postId && e?.authorId === authorId)
  const next = present
    ? entries.filter((e: any) => !(e?.postId === postId && e?.authorId === authorId))
    : [...entries, { postId, authorId, addedAt: Date.now() }]
  await saveCollectionPlain(
    social,
    key,
    'bookmarks',
    { name: 'Bookmarks', visibility: 'private', entries: next },
    existing?.state.revision ?? 0,
  )
  return !present
}

// ---- notifications ----

export async function sendNotificationBestEffort(
  social: FimgurSocial,
  key: KeyPair,
  recipientId: string,
  type: 'comment' | 'reply' | 'mention' | 'follow' | 'message',
  targetId: string,
): Promise<boolean> {
  if (recipientId === key.publicKeyHex) return true
  if (!AUTHOR_RE.test(recipientId)) return false
  for (const segment of [monthSegment(0, 1), monthSegment(0, 2), monthSegment(0, 3)]) {
    try {
      await social.sendNotification(key, segment, { recipientId, type, targetId } as any)
      return true
    } catch (e) {
      if (isTooLarge(e)) continue
      return false
    }
  }
  return false
}

export async function readOwnNotifications(social: FimgurSocial, userId: string, months = 6) {
  const seen = new Map<string, any>()
  for (const segment of recentSegments(months)) {
    try {
      const records = (await social.readNotifications(userId, segment)) as any[]
      for (const rec of records) seen.set(`${rec.senderId}/${rec.eventId}`, rec)
    } catch {}
  }
  return [...seen.values()].sort((a, b) => b.createdAt - a.createdAt)
}

// ---- private messages ----

export async function sendPrivateMessageBestEffort(
  social: FimgurSocial,
  key: KeyPair,
  recipientId: string,
  plaintext: string,
  opts: { prekeyStore?: PrekeyStore } = {},
) {
  if (!plaintext.trim()) throw new Error('Message cannot be empty.')
  if (opts.prekeyStore) {
    await social.ensurePrekeyBundle(key, opts.prekeyStore).catch(() => {})
  }
  let lastError: unknown
  for (const segment of [monthSegment(0, 1), monthSegment(0, 2), monthSegment(0, 3)]) {
    try {
      const result = opts.prekeyStore
        ? await social.sendForwardSecretPrivateMessage(key, segment, {
            recipientId,
            plaintext: plaintext.trim(),
          })
        : await social.sendPrivateMessage(key, segment, {
            recipientId,
            plaintext: plaintext.trim(),
          })
      await sendNotificationBestEffort(social, key, recipientId, 'message', key.publicKeyHex)
      return result.record as any
    } catch (e) {
      lastError = e
      if (!isTooLarge(e)) throw e
    }
  }
  throw lastError
}

export async function readOwnMessages(
  social: FimgurSocial,
  key: KeyPair,
  userId: string,
  months = 6,
  opts: { prekeyStore?: PrekeyStore } = {},
) {
  const seen = new Map<string, { record: any; plaintext: string }>()
  if (opts.prekeyStore) {
    await social.ensurePrekeyBundle(key, opts.prekeyStore).catch(() => {})
    try {
      const { items } = await social.readPrivateInboxSegments(
        key,
        userId,
        recentSegments(months),
        { prekeyStore: opts.prekeyStore },
      )
      for (const item of items) {
        const record = item.record as any
        seen.set(`${record.senderId}/${record.messageId}`, { record, plaintext: item.plaintext })
      }
      return [...seen.values()].sort((a, b) => b.record.createdAt - a.record.createdAt)
    } catch {}
  }
  for (const segment of recentSegments(months)) {
    try {
      const items = await social.readPrivateInbox(key, userId, segment)
      for (const item of items) {
        const record = item.record as any
        seen.set(`${record.senderId}/${record.messageId}`, { record, plaintext: item.plaintext })
      }
    } catch {}
  }
  return [...seen.values()].sort((a, b) => b.record.createdAt - a.record.createdAt)
}

// ---- moderation ----

export async function reportTarget(
  social: FimgurSocial,
  key: KeyPair,
  providerId: string,
  targetId: string,
  reason: string,
  label?: string,
) {
  if (!AUTHOR_RE.test(providerId)) throw new Error('Invalid provider id')
  return social.putModerationRecord(key, providerId, {
    kind: 'report',
    targetId,
    ...(label ? { label } : {}),
    ...(reason && reason.trim() ? { reason: reason.trim().slice(0, 512) } : {}),
  })
}

export async function labelTarget(
  social: FimgurSocial,
  key: KeyPair,
  providerId: string,
  targetId: string,
  label: string,
) {
  if (!AUTHOR_RE.test(providerId)) throw new Error('Invalid provider id')
  if (key.publicKeyHex !== providerId) throw new Error('Moderation labels must be signed by the provider identity')
  return social.putModerationRecord(key, providerId, { kind: 'label', targetId, label })
}

export async function filterTarget(
  social: FimgurSocial,
  key: KeyPair,
  providerId: string,
  targetId: string,
  action: 'hide' | 'warn' | 'blur',
  options: { label?: string; reason?: string } = {},
) {
  if (!AUTHOR_RE.test(providerId)) throw new Error('Invalid provider id')
  if (key.publicKeyHex !== providerId) throw new Error('Moderation filters must be signed by the provider identity')
  if (!['hide', 'warn', 'blur'].includes(action)) throw new Error('Invalid filter action (use hide, warn or blur)')
  return social.putModerationRecord(key, providerId, {
    kind: 'filter',
    targetId,
    action,
    ...(options.label ? { label: options.label } : {}),
    ...(options.reason ? { reason: options.reason.slice(0, 512) } : {}),
  })
}

export async function readModerationSummary(social: FimgurSocial, providerId: string) {
  if (!AUTHOR_RE.test(providerId)) throw new Error('Invalid provider id')
  const records = (await social.readModeration(providerId)) as any[]
  return { summary: summarizeModeration(records), records }
}

// ---- discovery/search ----

export async function collectDiscovery(
  social: FimgurSocial,
  publishers: string[],
  index: 'latest' | 'trending' | 'top' | 'tag' | 'search' = 'latest',
  bucket = 'all',
) {
  const seen = new Map<string, any>()
  for (const publisher of [...new Set(publishers)]) {
    if (!AUTHOR_RE.test(publisher)) continue
    try {
      const state = (await social.readDiscoveryIndex(discoveryParams(index, publisher, bucket))) as any
      if (!state) continue
      for (const entry of state.entries ?? []) seen.set(`${entry.authorId}/${entry.postId}`, entry)
    } catch {}
  }
  return [...seen.values()]
}

export async function searchDiscovery(
  social: FimgurSocial,
  query: string,
  sources: string[],
) {
  const q = String(query || '').trim().toLowerCase()
  if (!q) throw new Error('Search query required')
  const entries = await collectDiscovery(social, sources, 'latest', 'all')
  return entries
    .filter((e) => {
      if (String(e.title || '').toLowerCase().includes(q)) return true
      if ((e.tags || []).some((t: string) => t.toLowerCase().includes(q))) return true
      return `${e.authorId}:${e.postId}`.includes(q)
    })
    .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0))
}
