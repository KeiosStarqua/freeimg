// Core social command operations. Kept transport-agnostic so tests can inject
// an in-memory social client / media factory.
import {
  ProtocolError,
  buildCollectionState,
  canonicalJson,
  discoveryEntryFromPost,
  extractMentions,
  generateKeyPair,
  isTargetHidden,
  journalSegment,
  mergePublicFeedRecords,
  normalizeTags,
  openPrivateCollection,
  paramsFor,
  publicFeedDay,
  publicFeedShards,
  randomId,
  resolveHandleClaim,
  resolveReleaseTarget,
  sha256Hex,
  sortComments,
  summarizeModeration,
  tallyVotes,
  type FreeimgSocial,
  type KeyPair,
} from '@freeimg/protocol'
import {
  parseFreeimgRoute,
  postRef,
  socialMediaContext,
  uploadPublicImage,
} from '@freeimg/core'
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
      route = parseFreeimgRoute(text)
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

export async function publishIdentityWithUsername(social: FreeimgSocial, key: KeyPair, username: string) {
  if (!USERNAME_RE.test(username)) throw new Error('Invalid username (use [a-z0-9_.-]{1,32})')
  return social.publishIdentity(key, { username })
}

export function validateReferenceBudget(value: unknown, maxBytes = 4096): number {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Identity image reference must be an object.')
  const bytes = new TextEncoder().encode(canonicalJson(value)).length
  if (bytes > maxBytes)
    throw new Error(`Identity image reference is ${bytes} bytes; the protocol budget is ${maxBytes} bytes.`)
  return bytes
}

export interface ProfileUpdateInput {
  username?: string
  displayName?: string
  bio?: string
  links?: string[]
  /** undefined keeps the current avatar, null removes it, object sets it. */
  avatar?: Record<string, unknown> | null
  banner?: Record<string, unknown> | null
}

export async function publishProfileUpdate(
  social: FreeimgSocial,
  key: KeyPair,
  input: ProfileUpdateInput,
) {
  if (input.username !== undefined && !USERNAME_RE.test(input.username))
    throw new Error('Invalid username (use [a-z0-9_.-]{1,32})')
  if (input.links !== undefined) {
    if (!Array.isArray(input.links) || input.links.length > 16) throw new Error('Up to 16 links are allowed')
    for (const link of input.links) {
      if (typeof link !== 'string' || !link || new TextEncoder().encode(link).length > 256)
        throw new Error('Each link must be a non-empty string of at most 256 bytes')
    }
  }
  const avatar = input.avatar === undefined ? undefined : input.avatar === null ? null : (validateReferenceBudget(input.avatar), input.avatar)
  const banner = input.banner === undefined ? undefined : input.banner === null ? null : (validateReferenceBudget(input.banner), input.banner)
  const prev = (await social.readIdentity(key.publicKeyHex)) as any
  if (!prev && !input.username) {
    throw new Error('Identity profile not found; pass --username to publish the initial profile')
  }
  const base = {
    username: input.username ?? prev?.username ?? '',
    displayName: input.displayName ?? prev?.displayName ?? '',
    bio: input.bio ?? prev?.bio ?? '',
    links: input.links ?? (Array.isArray(prev?.links) ? prev.links : []),
  }
  if (input.displayName !== undefined && base.displayName.length > 64) throw new Error('Display name is too long')
  if (input.bio !== undefined && new TextEncoder().encode(base.bio).length > 1024) throw new Error('Bio is too long')
  let result: any
  if (prev && (avatar === null || banner === null)) {
    // updateIdentity copies avatar/banner; rewrite to drop a removed field.
    const nextAvatar = avatar === null ? undefined : avatar !== undefined ? avatar : prev.avatar
    const nextBanner = banner === null ? undefined : banner !== undefined ? banner : prev.banner
    result = await social.publishIdentity(key, {
      ...base,
      devices: prev.devices,
      deviceEpoch: prev.deviceEpoch,
      revision: (prev.revision as number) + 1,
      ...(nextAvatar !== undefined ? { avatar: nextAvatar } : {}),
      ...(nextBanner !== undefined ? { banner: nextBanner } : {}),
    })
  } else {
    const clean: any = { ...base }
    if (avatar !== undefined && avatar !== null) clean.avatar = avatar
    if (banner !== undefined && banner !== null) clean.banner = banner
    result = prev ? await social.updateIdentity(key, clean) : await social.publishIdentity(key, clean)
  }
  return result.state as any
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
  social: FreeimgSocial,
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

export async function publishPublicFeedForPost(
  social: FreeimgSocial,
  key: KeyPair,
  post: any,
  remove = false,
) {
  const tombstone = remove || post.status !== 'active' || post.visibility !== 'public'
  const revision = Math.max(1, Number(post.revision) || 1)
  const thumbnail = post.items?.[0]?.reference
  // Record-log merge is LWW by revision, so no pre-write read is needed.
  await social.publishPublicFeedEntry(key, {
    postId: post.postId,
    authorId: post.authorId,
    title: post.title ?? '',
    tags: post.tags ?? [],
    ...(thumbnail !== undefined ? { thumbnail } : {}),
    createdAt: post.createdAt,
    postRevision: revision,
    deleted: tombstone,
    revision,
  })
}

export async function appendJournalSafe(social: FreeimgSocial, key: KeyPair, type: string, target: string) {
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
  social: FreeimgSocial,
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
  await publishPublicFeedForPost(social, key, state, state.visibility !== 'public')
  return { postId: result.postId, state }
}

export async function createImagePost(
  social: FreeimgSocial,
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

export async function getPost(social: FreeimgSocial, ref: string, postId?: string) {
  const parsed = parsePostRef(ref, postId)
  return social.readPost(parsed.authorId, parsed.postId)
}

export async function editPost(
  social: FreeimgSocial,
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
  await publishPublicFeedForPost(social, key, state, state.status !== 'active' || state.visibility !== 'public')
  return state
}

export async function deletePost(social: FreeimgSocial, key: KeyPair, ref: string) {
  const { authorId, postId } = parsePostRef(ref)
  if (authorId !== key.publicKeyHex) throw new Error('Cannot delete a post owned by another identity')
  const result = await social.deletePost(key, postId)
  const state = result.state as any
  await appendJournalSafe(social, key, 'post.deleted', postRef(authorId, postId))
  await publishDiscoveryForPost(social, key, state, true)
  await publishPublicFeedForPost(social, key, state, true)
  return state
}

// ---- comments ----

export function commentSlot(n: number) {
  return { epoch: 0, shard: '00', segment: String(n).padStart(5, '0') }
}

export async function readAllComments(social: FreeimgSocial, postId: string, pages = 5) {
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

export async function listComments(social: FreeimgSocial, postId: string, order: 'new' | 'old' | 'top' | 'best' = 'old') {
  const records = await readAllComments(social, postId)
  return sortComments(records, order) as any[]
}

export async function addCommentAuto(
  social: FreeimgSocial,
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

export async function notifyCommentBestEffort(
  social: FreeimgSocial,
  key: KeyPair,
  postAuthorId: string,
  postId: string,
  record: { content?: string; parentId?: string },
): Promise<string[]> {
  const warnings: string[] = []
  const ref = postRef(postAuthorId, postId)
  if (postAuthorId !== key.publicKeyHex) {
    const ok = await sendNotificationBestEffort(social, key, postAuthorId, 'comment', ref)
    if (!ok) warnings.push('post author notification')
  }
  const parentAuthor = record.parentId ? String(record.parentId).split(':')[0] : ''
  if (parentAuthor && parentAuthor !== key.publicKeyHex) {
    const ok = await sendNotificationBestEffort(social, key, parentAuthor, 'reply', ref)
    if (!ok) warnings.push('reply notification')
  }
  for (const handle of extractMentions(record.content ?? '')) {
    const resolved = await resolveHandleQuery(social, handle)
    if (resolved && resolved.owner !== key.publicKeyHex) {
      const ok = await sendNotificationBestEffort(social, key, resolved.owner, 'mention', ref)
      if (!ok) warnings.push('@' + handle + ' notification')
    }
  }
  return warnings
}

export async function editCommentAuto(
  social: FreeimgSocial,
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
  social: FreeimgSocial,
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

export function voteTargetForComment(
  postId: string,
  comment: { authorId: string; commentId: string },
): string {
  return sha256Hex(new TextEncoder().encode(`comment:${postId}:${comment.authorId}:${comment.commentId}`))
}

export async function castVoteValue(
  social: FreeimgSocial,
  key: KeyPair,
  postRefInput: string,
  value: -1 | 0 | 1,
  opts: { commentRef?: string } = {},
) {
  const { authorId, postId } = parsePostRef(postRefInput)
  const target = opts.commentRef
    ? voteTargetForComment(postId, parseCommentRef(opts.commentRef))
    : voteTargetForPost(authorId, postId)
  return social.castVote(key, target, value)
}

export async function readTallyForPost(
  social: FreeimgSocial,
  postRefInput: string,
  opts: { commentRef?: string } = {},
) {
  const { authorId, postId } = parsePostRef(postRefInput)
  const target = opts.commentRef
    ? voteTargetForComment(postId, parseCommentRef(opts.commentRef))
    : voteTargetForPost(authorId, postId)
  return social.readVoteTally(target)
}

export async function readOwnVote(social: FreeimgSocial, key: KeyPair, targetId: string) {
  const records = (await social.readVoteBucket(targetId, key.publicKeyHex)) as any[]
  const mine = records.filter((r) => r.voterId === key.publicKeyHex)
  mine.sort((a, b) => (b.revision ?? 0) - (a.revision ?? 0))
  return mine[0] ?? null
}

// ---- views ----

export async function recordPostView(
  social: FreeimgSocial,
  postRefInput: string,
  opts: { viewedAt?: number; viewId?: string } = {},
) {
  const { authorId, postId } = parsePostRef(postRefInput)
  const target = voteTargetForPost(authorId, postId)
  const viewer = generateKeyPair()
  return social.recordView(viewer, target, { viewedAt: opts.viewedAt, viewId: opts.viewId })
}

export async function readPostViews(social: FreeimgSocial, postRefInput: string) {
  const { authorId, postId } = parsePostRef(postRefInput)
  return social.readViewCount(voteTargetForPost(authorId, postId))
}

// ---- social graph ----

export async function setEdge(
  social: FreeimgSocial,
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
  social: FreeimgSocial,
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

export async function claimHandleOp(social: FreeimgSocial, key: KeyPair, handle: string) {
  if (!HANDLE_RE.test(handle)) throw new Error('Invalid handle (use [a-z0-9_]{3,32})')
  const result = await social.claimHandle(handle, key)
  return result.record as any
}

export async function resolveHandleQuery(social: FreeimgSocial, query: string) {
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

export async function resolveRecipient(social: FreeimgSocial, input: string): Promise<string> {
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
  social: FreeimgSocial,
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
  social: FreeimgSocial,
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
  social: FreeimgSocial,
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

export async function listCollections(social: FreeimgSocial, key: KeyPair, ids: string[]) {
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

export async function addToCollection(
  social: FreeimgSocial,
  key: KeyPair,
  collectionId: string,
  postRefInput: string,
  add = true,
) {
  if (!TOKEN_RE.test(collectionId)) throw new Error('Invalid collection id')
  const { authorId, postId } = parsePostRef(postRefInput)
  const existing = await readCollectionPlain(social, key, key.publicKeyHex, collectionId)
  if (!existing) throw new Error('Collection not found.')
  const entries = existing.entries as any[]
  const matches = (e: any) =>
    e?.postId === postId && (existing.visibility === 'private' ? !e?.authorId || e.authorId === authorId : true)
  const present = entries.some(matches)
  let next: any[]
  if (add) {
    if (present) return { added: false, changed: false }
    const entry =
      existing.visibility === 'private'
        ? { postId, authorId, addedAt: Date.now() }
        : {
            postId,
            addedAt: Date.now(),
            position: String(Date.now()).padStart(16, '0') + entries.length,
          }
    next = [...entries, entry]
  } else {
    if (!present) return { added: false, changed: false }
    next = entries.filter((e) => !matches(e))
  }
  await saveCollectionPlain(
    social,
    key,
    collectionId,
    { name: existing.name, description: existing.description, visibility: existing.visibility, entries: next },
    existing.state.revision,
  )
  return { added: add, changed: true }
}

export async function editCollection(
  social: FreeimgSocial,
  key: KeyPair,
  collectionId: string,
  changes: { name?: string; description?: string; visibility?: 'public' | 'unlisted' | 'private' },
) {
  if (!TOKEN_RE.test(collectionId)) throw new Error('Invalid collection id')
  const existing = await readCollectionPlain(social, key, key.publicKeyHex, collectionId)
  if (!existing) throw new Error('Collection not found.')
  const visibility = (changes.visibility ?? existing.visibility) as 'public' | 'unlisted' | 'private'
  if (!['public', 'unlisted', 'private'].includes(visibility)) throw new Error('Invalid visibility')
  const name = changes.name ?? existing.name
  const description = changes.description !== undefined ? (changes.description || undefined) : existing.description
  const entries = (existing.entries as any[]).map((e) =>
    visibility === 'private'
      ? { postId: e.postId, ...(e.authorId ? { authorId: e.authorId } : {}), addedAt: e.addedAt ?? Date.now() }
      : {
          postId: e.postId,
          addedAt: e.addedAt ?? Date.now(),
          position: e.position ?? String(Date.now()).padStart(16, '0') + Math.floor(Math.random() * 1000),
        },
  )
  const state = await saveCollectionPlain(
    social,
    key,
    collectionId,
    { name, description, visibility, entries },
    existing.state.revision,
  )
  return { id: collectionId, ref: postRef(key.publicKeyHex, collectionId), state }
}

export async function toggleBookmark(
  social: FreeimgSocial,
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
  social: FreeimgSocial,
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

export async function readOwnNotifications(social: FreeimgSocial, userId: string, months = 6) {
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
  social: FreeimgSocial,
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
  social: FreeimgSocial,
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
  social: FreeimgSocial,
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
  social: FreeimgSocial,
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
  social: FreeimgSocial,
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

export async function readModerationSummary(social: FreeimgSocial, providerId: string) {
  if (!AUTHOR_RE.test(providerId)) throw new Error('Invalid provider id')
  const records = (await social.readModeration(providerId)) as any[]
  return { summary: summarizeModeration(records), records }
}

// ---- discovery/search ----

export async function collectDiscovery(
  social: FreeimgSocial,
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
  social: FreeimgSocial,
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

// ---- global public feed and aggregated reads (mirror web store.ts) ----

function discoveryEntryFromFeed(record: any) {
  const entry: any = {
    postId: record.postId,
    authorId: record.authorId,
    title: record.title,
    tags: record.tags,
    createdAt: record.createdAt,
    postRevision: record.postRevision,
    scoreEstimate: 0,
  }
  if (record.thumbnail !== undefined) entry.thumbnail = record.thumbnail
  return entry
}

export async function collectPublicFeed(
  social: FreeimgSocial,
  days = 2,
  now = Date.now(),
) {
  const records: any[] = []
  for (let i = 0; i < days; i++) {
    const day = publicFeedDay(now - i * 86_400_000)
    for (const shard of publicFeedShards()) {
      try {
        const state = (await social.read(paramsFor.publicFeed(day, shard))) as any
        if (state?.records) records.push(...state.records)
      } catch {}
    }
  }
  return mergePublicFeedRecords(records).map((r) => discoveryEntryFromFeed(r))
}

export function displayOrder(index: 'latest' | 'trending' | 'top' | 'tag' | 'search') {
  if (index === 'trending' || index === 'top') {
    return (a: any, b: any) => (b.scoreEstimate ?? 0) - (a.scoreEstimate ?? 0) || (b.createdAt ?? 0) - (a.createdAt ?? 0)
  }
  return (a: any, b: any) => (b.createdAt ?? 0) - (a.createdAt ?? 0)
}

export interface FeedItem {
  entry: any
  post: any
}

export async function verifyEntries(
  social: FreeimgSocial,
  entries: any[],
  limit = 36,
  opts: { blocked?: string[]; muted?: string[] } = {},
): Promise<FeedItem[]> {
  const blocked = new Set(opts.blocked ?? [])
  const muted = new Set(opts.muted ?? [])
  const candidates = entries.filter((entry) => !blocked.has(entry.authorId) && !muted.has(entry.authorId))
  const out: FeedItem[] = []
  for (const entry of candidates) {
    if (out.length >= limit) break
    try {
      const post = (await social.readPost(entry.authorId, entry.postId)) as any
      if (!post || post.status !== 'active' || post.visibility !== 'public') continue
      out.push({ entry, post })
    } catch {}
  }
  return out
}

export async function loadFeed(
  social: FreeimgSocial,
  publishers: string[],
  index: 'latest' | 'trending' | 'top' | 'tag' | 'search' = 'latest',
  bucket = 'all',
  limit = 36,
  opts: { blocked?: string[]; muted?: string[] } = {},
): Promise<FeedItem[]> {
  const entries = (await collectDiscovery(social, publishers, index, bucket)).sort(displayOrder(index))
  return verifyEntries(social, entries, limit, opts)
}

export async function loadGlobalFeed(
  social: FreeimgSocial,
  limit = 36,
  days = 2,
  opts: { blocked?: string[]; muted?: string[] } = {},
): Promise<FeedItem[]> {
  const entries = (await collectPublicFeed(social, days)).sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0))
  return verifyEntries(social, entries, limit, opts)
}

export async function searchIndexFeed(
  social: FreeimgSocial,
  publishers: string[],
  query: string,
  limit = 36,
  opts: { blocked?: string[]; muted?: string[] } = {},
): Promise<FeedItem[] | null> {
  const tokens = [
    ...new Set(
      query
        .toLowerCase()
        .split(/[^a-z0-9_-]+/)
        .filter((t) => /^[a-z0-9_-]{1,32}$/.test(t)),
    ),
  ].slice(0, 6)
  if (!tokens.length) return []
  const matches = new Map<string, { entry: any; hits: Set<string>; publisher: string }>()
  let indexFound = false
  for (const publisher of [...new Set(publishers)]) {
    for (const token of tokens) {
      try {
        const state = (await social.readDiscoveryIndex(discoveryParams('search', publisher, token))) as any
        if (!state) continue
        indexFound = true
        for (const entry of state.entries ?? []) {
          const key = `${entry.authorId}/${entry.postId}`
          const current = matches.get(key)
          if (!current) matches.set(key, { entry, hits: new Set([token]), publisher })
          else if (current.publisher === publisher) {
            current.hits.add(token)
            if ((entry.scoreEstimate ?? 0) > (current.entry.scoreEstimate ?? 0)) current.entry = entry
          }
        }
      } catch {}
    }
  }
  if (!indexFound) return null
  const entries = [...matches.values()]
    .filter((m) => m.hits.size === tokens.length)
    .map((m) => m.entry)
    .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0))
  return verifyEntries(social, entries, limit, opts)
}

export async function searchFeed(
  social: FreeimgSocial,
  publishers: string[],
  query: string,
  limit = 36,
  opts: { blocked?: string[]; muted?: string[] } = {},
): Promise<FeedItem[]> {
  const q = String(query || '').trim().toLowerCase()
  if (!q) throw new Error('Search query required')
  const indexed = await searchIndexFeed(social, publishers, q, limit, opts).catch(() => null)
  if (indexed) return indexed
  const [discovery, global] = await Promise.all([
    loadFeed(social, publishers, 'latest', 'all', limit, opts),
    loadGlobalFeed(social, limit, 2, opts),
  ])
  const seen = new Map<string, FeedItem>()
  for (const item of [...discovery, ...global]) {
    const key = `${item.post.authorId}/${item.post.postId}`
    if (!seen.has(key)) seen.set(key, item)
  }
  return [...seen.values()].filter(({ post }) =>
    `${post.title}\n${post.description}\n${(post.tags || []).join(' ')}`.toLowerCase().includes(q),
  )
}

export function mergeFeedItems(...lists: FeedItem[][]): FeedItem[] {
  const merged = new Map<string, FeedItem>()
  for (const list of lists) {
    for (const item of list) {
      const key = `${item.post.authorId}/${item.post.postId}`
      if (!merged.has(key)) merged.set(key, item)
    }
  }
  return [...merged.values()]
}

export function readRecentJournal(social: FreeimgSocial, userId: string, months = 3) {
  const seen = new Map<string, any>()
  const segments = recentSegments(months)
  return (async () => {
    for (const segment of segments) {
      try {
        const records = (await social.readJournal(userId, segment)) as any[]
        for (const rec of records) seen.set(rec.eventId, rec)
      } catch {}
    }
    return [...seen.values()].sort((a, b) => b.timestamp - a.timestamp || b.sequence - a.sequence)
  })()
}

export async function loadAuthorFeed(
  social: FreeimgSocial,
  authorId: string,
  limit = 48,
  opts: { blocked?: string[]; muted?: string[] } = {},
): Promise<FeedItem[]> {
  const [ownIndex, global, journal] = await Promise.all([
    collectDiscovery(social, [authorId], 'latest', 'all'),
    collectPublicFeed(social),
    readRecentJournal(social, authorId, 4).catch(() => [] as any[]),
  ])
  const entries = new Map<string, any>()
  for (const entry of ownIndex) entries.set(`${entry.authorId}/${entry.postId}`, entry)
  for (const entry of global) {
    if (entry.authorId === authorId) entries.set(`${entry.authorId}/${entry.postId}`, entry)
  }
  const sorted = [...entries.values()].sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0))
  const items = await verifyEntries(social, sorted, limit, opts)
  const posts = new Map(items.map((item) => [item.post.postId, item]))
  for (const entry of journal) {
    if (entry.type !== 'post.created' && entry.type !== 'post.updated') continue
    const prefix = `${authorId}:`
    if (typeof entry.target !== 'string' || !entry.target.startsWith(prefix)) continue
    const postId = entry.target.slice(prefix.length)
    if (!POST_ID_RE.test(postId) || posts.has(postId)) continue
    try {
      const post = (await social.readPost(authorId, postId)) as any
      if (!post || post.status !== 'active' || post.visibility !== 'public') continue
      const item: FeedItem = {
        entry: discoveryEntryFromPost(post, 0, post.items?.[0]?.reference),
        post,
      }
      posts.set(postId, item)
      if (posts.size >= limit) break
    } catch {}
  }
  return [...posts.values()].sort((a, b) => (b.post.createdAt ?? 0) - (a.post.createdAt ?? 0))
}

export async function loadFollowingFeed(
  social: FreeimgSocial,
  input: { following: string[]; tags: string[]; publishers: string[]; limit?: number },
  opts: { blocked?: string[]; muted?: string[] } = {},
): Promise<FeedItem[]> {
  const limit = input.limit ?? 36
  const userItems = await loadFeed(social, input.following, 'latest', 'all', limit, opts)
  const tagItems: FeedItem[] = []
  for (const tag of input.tags) {
    try {
      tagItems.push(...(await loadFeed(social, input.publishers, 'tag', tag, 24, opts)))
    } catch {}
  }
  return mergeFeedItems(userItems, tagItems).sort((a, b) => b.post.createdAt - a.post.createdAt).slice(0, limit)
}

export async function moderateFeed(
  social: FreeimgSocial,
  items: FeedItem[],
  providers: string[],
): Promise<FeedItem[]> {
  const clean = [...new Set(providers.filter((p) => AUTHOR_RE.test(p)))]
  if (!clean.length) return items
  const records: any[] = []
  for (const provider of clean) {
    try {
      records.push(...((await social.readModeration(provider)) as any[]))
    } catch {}
  }
  const summary = summarizeModeration(records)
  return items.filter((item) => !isTargetHidden(summary, voteTargetForPost(item.post.authorId, item.post.postId)))
}

// ---- release registry ----

export async function readReleaseRecord(social: FreeimgSocial, protocol: string, authority: string) {
  return (await social.readRelease(protocol, authority)) as any
}

export async function publishReleaseRecord(
  social: FreeimgSocial,
  key: KeyPair,
  protocol: string,
  input: {
    currentVersion: number
    wasmHash: string
    migrations?: { from: number; to: number; wasmHash: string }[]
  },
) {
  if (!protocol || !protocol.trim()) throw new Error('Release protocol is required')
  if (input.migrations !== undefined && !Array.isArray(input.migrations))
    throw new Error('Migrations must be a JSON array')
  const prev = await readReleaseRecord(social, protocol.trim(), key.publicKeyHex)
  const result = await social.publishRelease(key, protocol.trim(), {
    currentVersion: input.currentVersion,
    wasmHash: input.wasmHash,
    migrations: input.migrations ?? [],
    revision: (prev?.revision ?? 0) + 1,
  })
  return { state: result.state as any, prev }
}

export function resolveReleaseFrom(state: any, fromVersion: number) {
  return resolveReleaseTarget(state, fromVersion)
}
