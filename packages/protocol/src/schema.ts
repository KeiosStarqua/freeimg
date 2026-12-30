// State schemas, signature checks and CRDT merge rules mirroring
// contracts/social-object/src/validate.rs.
import {
  canonicalBytes,
  canonicalJson,
  cmpBytes,
  hasOwn,
  isPlainObject,
  parseCanonicalJson,
  withoutSignature,
} from './canonical.ts'
import {
  verifyPayload,
  verifyStateSignature,
} from './crypto.ts'
import { ProtocolError } from './errors.ts'
import {
  CAPS,
  DISCOVERY_KINDS,
  RECORD_LOG_KINDS,
  SIGNATURE_DOMAINS,
  TAGS,
  isDigits,
  isHandle,
  isHex,
  isProtocolName,
  isPubKey,
  isSegment,
  isShard,
  isShortId,
  isSig,
  isTag,
  parseParams,
  publicFeedShard,
  socialShard,
  viewShard,
  voteShard,
  type DecodedParams,
  type Kind,
} from './params.ts'
import { shardFor } from './crypto.ts'

type Obj = Record<string, unknown>

function fail(msg: string): never {
  throw new ProtocolError('INVALID', msg)
}

function asObj(v: unknown, what = 'value'): Obj {
  if (!isPlainObject(v)) fail(`Expected object for ${what}`)
  return v
}

function keysAllowed(o: Obj, required: string[], optional: string[] = []) {
  for (const k of Object.keys(o)) {
    if (!required.includes(k) && !optional.includes(k)) fail(`Unexpected field ${k}`)
  }
  for (const k of required) if (!hasOwn(o, k)) fail(`Missing field ${k}`)
}

function field(o: Obj, k: string): unknown {
  if (!hasOwn(o, k)) fail(`Missing field ${k}`)
  return o[k]
}

function strField(o: Obj, k: string): string {
  const v = field(o, k)
  if (typeof v !== 'string') fail(`Expected string field ${k}`)
  return v
}

function optStr(o: Obj, k: string): string | undefined {
  if (!hasOwn(o, k)) return undefined
  const v = o[k]
  if (typeof v !== 'string') fail(`Expected string field ${k}`)
  return v
}

function boolField(o: Obj, k: string): boolean {
  const v = field(o, k)
  if (typeof v !== 'boolean') fail(`Expected boolean field ${k}`)
  return v
}

function uintField(o: Obj, k: string): number {
  const v = field(o, k)
  if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < 0) fail(`Expected unsigned integer ${k}`)
  return v
}

function intField(o: Obj, k: string): number {
  const v = field(o, k)
  if (typeof v !== 'number' || !Number.isSafeInteger(v)) fail(`Expected integer ${k}`)
  return v
}

function strArray(o: Obj, k: string, maxLen: number): string[] {
  const v = field(o, k)
  if (!Array.isArray(v) || v.length > maxLen) fail(`Expected array ${k}`)
  return v.map((item) => {
    if (typeof item !== 'string') fail(`Expected string in ${k}`)
    return item
  })
}

const enc = new TextEncoder()
function checkLen(s: string, max: number) {
  if (enc.encode(s).length > max) fail('String exceeds limit')
}

function checkObjectBudget(o: Obj, k: string, maxBytes: number) {
  const v = field(o, k)
  if (!isPlainObject(v)) fail(`Expected object ${k}`)
  if (canonicalBytes(v).length > maxBytes) fail(`Object ${k} exceeds budget`)
}

function checkSortedUnique(keys: string[]) {
  for (let i = 1; i < keys.length; i++) if (keys[i - 1] >= keys[i]) fail('Keys must be strictly sorted and unique')
}

function verifyState(state: Obj, signer: string, domain: string) {
  if (!verifyStateSignature(state, signer, domain)) fail('Invalid state signature')
}

function verifyRecordSig(record: Obj, signer: string, domain: string) {
  const sig = strField(record, 'signature')
  if (!isSig(sig)) fail('Invalid signature encoding')
  const payload = withoutSignature(record)
  if (!verifyPayload(signer, domain, payload, sig)) fail('Invalid record signature')
}

function isB64uString(s: string, min: number, max: number): boolean {
  return s.length >= min && s.length <= max && s.length % 4 !== 1 && /^[A-Za-z0-9_-]*$/.test(s)
}

// ---------- signed documents ----------

export function validateIdentity(p: DecodedParams, value: unknown): number {
  const o = asObj(value)
  keysAllowed(
    o,
    [
      'version',
      'publicKey',
      'username',
      'displayName',
      'bio',
      'links',
      'devices',
      'deviceEpoch',
      'signer',
      'revision',
      'signature',
    ],
    ['avatar', 'banner'],
  )
  if (uintField(o, 'version') !== 1) fail('Unsupported identity version')
  const root = p.args[0]
  if (strField(o, 'publicKey') !== root) fail('Identity publicKey mismatch')
  const username = strField(o, 'username')
  if (!/^[a-z0-9_.-]{1,32}$/.test(username)) fail('Invalid username')
  checkLen(strField(o, 'displayName'), 64)
  checkLen(strField(o, 'bio'), 1024)
  const links = strArray(o, 'links', 16)
  for (const link of links) if (!link || enc.encode(link).length > 256) fail('Invalid identity link')
  if (hasOwn(o, 'avatar')) checkObjectBudget(o, 'avatar', 4096)
  if (hasOwn(o, 'banner')) checkObjectBudget(o, 'banner', 4096)
  const deviceEpoch = uintField(o, 'deviceEpoch')
  const devicesRaw = field(o, 'devices')
  if (!Array.isArray(devicesRaw) || devicesRaw.length > 16) fail('Invalid devices')
  const deviceKeys: string[] = []
  for (const d of devicesRaw) {
    const dev = asObj(d, 'device')
    keysAllowed(dev, ['key', 'proof'])
    const key = strField(dev, 'key')
    const proof = strField(dev, 'proof')
    if (!isPubKey(key) || !isSig(proof)) fail('Invalid device grant')
    if (!verifyPayload(root, SIGNATURE_DOMAINS.identityDevice, { identity: root, device: key, epoch: deviceEpoch }, proof))
      fail('Invalid device proof')
    deviceKeys.push(key)
  }
  checkSortedUnique(deviceKeys)
  const signer = strField(o, 'signer')
  if (!isPubKey(signer)) fail('Invalid signer')
  if (signer !== root && !deviceKeys.includes(signer)) fail('Unauthorized identity signer')
  const revision = uintField(o, 'revision')
  if (revision === 0) fail('Invalid revision')
  verifyState(o, signer, TAGS.identity)
  return revision
}

export function validatePost(p: DecodedParams, value: unknown): number {
  const o = asObj(value)
  keysAllowed(
    o,
    [
      'version',
      'postId',
      'authorId',
      'title',
      'description',
      'tags',
      'items',
      'visibility',
      'status',
      'createdAt',
      'updatedAt',
      'revision',
      'signature',
    ],
    ['contentWarning'],
  )
  if (uintField(o, 'version') !== 1) fail('Unsupported post version')
  const author = p.args[0]
  if (strField(o, 'authorId') !== author || strField(o, 'postId') !== p.args[1]) fail('Post scope mismatch')
  checkLen(strField(o, 'title'), 256)
  checkLen(strField(o, 'description'), 8192)
  const tags = strArray(o, 'tags', 16)
  for (const tag of tags) if (!isTag(tag)) fail('Invalid post tag')
  checkSortedUnique(tags)
  const cw = optStr(o, 'contentWarning')
  if (cw !== undefined) checkLen(cw, 256)
  const itemsRaw = field(o, 'items')
  if (!Array.isArray(itemsRaw) || itemsRaw.length > 64) fail('Invalid post items')
  const itemIds: string[] = []
  for (const item of itemsRaw) {
    const it = asObj(item, 'media item')
    keysAllowed(it, ['id', 'reference', 'kind', 'width', 'height'], ['caption', 'altText'])
    const id = strField(it, 'id')
    if (!isShortId(id)) fail('Invalid media item id')
    itemIds.push(id)
    checkObjectBudget(it, 'reference', 4096)
    if (!['image', 'gif', 'video'].includes(strField(it, 'kind'))) fail('Invalid media kind')
    const w = uintField(it, 'width')
    const h = uintField(it, 'height')
    if (!w || !h || w > 16384 || h > 16384 || w * h > 40_000_000) fail('Invalid media dimensions')
    const caption = optStr(it, 'caption')
    if (caption !== undefined) checkLen(caption, 1024)
    const alt = optStr(it, 'altText')
    if (alt !== undefined) checkLen(alt, 1024)
  }
  if (new Set(itemIds).size !== itemIds.length) fail('Duplicate media item id')
  if (!['public', 'unlisted'].includes(strField(o, 'visibility'))) fail('Invalid visibility')
  if (!['active', 'deleted'].includes(strField(o, 'status'))) fail('Invalid status')
  const created = uintField(o, 'createdAt')
  const updated = uintField(o, 'updatedAt')
  if (updated < created) fail('updatedAt before createdAt')
  const revision = uintField(o, 'revision')
  if (revision === 0) fail('Invalid revision')
  verifyState(o, author, TAGS.post)
  return revision
}

export function validateCollection(p: DecodedParams, value: unknown): number {
  const o = asObj(value)
  keysAllowed(
    o,
    ['version', 'collectionId', 'owner', 'name', 'visibility', 'entries', 'revision', 'signature'],
    ['description', 'encrypted'],
  )
  if (uintField(o, 'version') !== 1) fail('Unsupported collection version')
  const owner = p.args[0]
  if (strField(o, 'owner') !== owner || strField(o, 'collectionId') !== p.args[1]) fail('Collection scope mismatch')
  checkLen(strField(o, 'name'), 128)
  const desc = optStr(o, 'description')
  if (desc !== undefined) checkLen(desc, 1024)
  const visibility = strField(o, 'visibility')
  if (!['public', 'unlisted', 'private'].includes(visibility)) fail('Invalid visibility')
  const entriesRaw = field(o, 'entries')
  if (!Array.isArray(entriesRaw) || entriesRaw.length > 512) fail('Invalid collection entries')
  let prev: [string, string] | null = null
  for (const e of entriesRaw) {
    const eo = asObj(e, 'collection entry')
    keysAllowed(eo, ['postId', 'addedAt', 'position'])
    const postId = strField(eo, 'postId')
    if (!isTokenText(postId, 1, 160)) fail('Invalid collection postId')
    uintField(eo, 'addedAt')
    const position = strField(eo, 'position')
    if (!isTokenText(position, 1, 64)) fail('Invalid collection position')
    const cur: [string, string] = [position, postId]
    if (prev && (prev[0] > cur[0] || (prev[0] === cur[0] && prev[1] >= cur[1]))) {
      fail('Collection entries not sorted')
    }
    prev = cur
  }
  if (visibility === 'private') {
    if (entriesRaw.length) fail('Private collection carries plaintext entries')
    if (strField(o, 'name') !== '' || hasOwn(o, 'description'))
      fail('Private collection leaks plaintext metadata')
    const encObj = asObj(field(o, 'encrypted'), 'encrypted')
    keysAllowed(encObj, ['alg', 'nonce', 'ciphertext'])
    if (strField(encObj, 'alg') !== 'aes-256-gcm') fail('Unsupported collection cipher')
    if (!isB64uString(strField(encObj, 'nonce'), 16, 16)) fail('Invalid nonce')
    const ct = strField(encObj, 'ciphertext')
    if (!isB64uString(ct, 24, 200_000)) fail('Invalid ciphertext')
    if (Math.floor((ct.length * 3) / 4) < 17) fail('Ciphertext too short')
  } else if (hasOwn(o, 'encrypted')) {
    fail('Public collection must not carry ciphertext')
  }
  const revision = uintField(o, 'revision')
  if (revision === 0) fail('Invalid revision')
  verifyState(o, owner, TAGS.collection)
  return revision
}

function isTokenText(s: string, min: number, max: number) {
  return s.length >= min && s.length <= max && /^[A-Za-z0-9_.:-]*$/.test(s)
}

export function validateRelease(p: DecodedParams, value: unknown): number {
  const o = asObj(value)
  keysAllowed(
    o,
    ['version', 'protocol', 'authority', 'currentVersion', 'wasmHash', 'migrations', 'revision', 'signature'],
  )
  if (uintField(o, 'version') !== 1) fail('Unsupported release version')
  const authority = p.args[1]
  if (strField(o, 'protocol') !== p.args[0] || strField(o, 'authority') !== authority) fail('Release scope mismatch')
  const current = uintField(o, 'currentVersion')
  if (current === 0) fail('Invalid currentVersion')
  if (!isHex(strField(o, 'wasmHash'), 64)) fail('Invalid wasmHash')
  const migrationsRaw = field(o, 'migrations')
  if (!Array.isArray(migrationsRaw) || migrationsRaw.length > 64) fail('Invalid migrations')
  let prevFrom: number | null = null
  for (const m of migrationsRaw) {
    const mo = asObj(m, 'migration')
    keysAllowed(mo, ['from', 'to', 'wasmHash'])
    const from = uintField(mo, 'from')
    const to = uintField(mo, 'to')
    if (from === 0 || to <= from || to > current || !isHex(strField(mo, 'wasmHash'), 64)) fail('Invalid migration')
    if (prevFrom !== null && from <= prevFrom) fail('Migrations must be sorted by from')
    prevFrom = from
  }
  const revision = uintField(o, 'revision')
  if (revision === 0) fail('Invalid revision')
  verifyState(o, authority, TAGS.release)
  return revision
}

export function validateDiscovery(p: DecodedParams, value: unknown): number {
  const o = asObj(value)
  keysAllowed(o, ['version', 'index', 'publisher', 'bucket', 'shard', 'entries', 'revision', 'signature'])
  if (uintField(o, 'version') !== 1) fail('Unsupported discovery version')
  const publisher = p.args[1]
  if (
    strField(o, 'index') !== p.args[0] ||
    strField(o, 'publisher') !== publisher ||
    strField(o, 'bucket') !== p.args[2] ||
    strField(o, 'shard') !== p.args[3]
  ) {
    fail('Discovery scope mismatch')
  }
  const entriesRaw = field(o, 'entries')
  if (!Array.isArray(entriesRaw) || entriesRaw.length > 1024) fail('Invalid discovery entries')
  const keys: string[] = []
  for (const e of entriesRaw) {
    const eo = asObj(e, 'discovery entry')
    keysAllowed(
      eo,
      ['postId', 'authorId', 'title', 'tags', 'createdAt', 'postRevision', 'scoreEstimate'],
      ['thumbnail'],
    )
    const postId = strField(eo, 'postId')
    const authorId = strField(eo, 'authorId')
    if (!isShortId(postId) || !isPubKey(authorId)) fail('Invalid discovery entry ids')
    keys.push(`${authorId}/${postId}`)
    checkLen(strField(eo, 'title'), 256)
    const tags = strArray(eo, 'tags', 16)
    for (const tag of tags) if (!isTag(tag)) fail('Invalid discovery tag')
    checkSortedUnique(tags)
    if (hasOwn(eo, 'thumbnail')) checkObjectBudget(eo, 'thumbnail', 4096)
    uintField(eo, 'createdAt')
    if (uintField(eo, 'postRevision') === 0) fail('Invalid postRevision')
    uintField(eo, 'scoreEstimate')
  }
  checkSortedUnique(keys)
  const revision = uintField(o, 'revision')
  if (revision === 0) fail('Invalid revision')
  verifyState(o, publisher, TAGS.discovery)
  return revision
}

// ---------- record logs ----------

export interface ValidatedRecord {
  key: string
  revision: number
  value: Obj
}

function validateHandleRecord(p: DecodedParams, r: Obj): ValidatedRecord {
  keysAllowed(r, ['handle', 'owner', 'identityId', 'revision', 'signature'])
  if (strField(r, 'handle') !== p.args[0]) fail('Handle record scope mismatch')
  const owner = strField(r, 'owner')
  if (!isPubKey(owner) || strField(r, 'identityId') !== owner) fail('Invalid handle owner')
  const revision = uintField(r, 'revision')
  if (revision === 0) fail('Invalid revision')
  verifyRecordSig(r, owner, SIGNATURE_DOMAINS.handleClaim)
  return { key: owner, revision, value: r }
}

function validateJournalRecord(p: DecodedParams, r: Obj): ValidatedRecord {
  keysAllowed(r, ['authorId', 'eventId', 'type', 'target', 'timestamp', 'sequence', 'signature'])
  const author = p.args[0]
  if (strField(r, 'authorId') !== author) fail('Journal author mismatch')
  const eventId = strField(r, 'eventId')
  if (!isTokenText(eventId, 1, 128)) fail('Invalid eventId')
  if (
    !['post.created', 'post.updated', 'post.deleted', 'comment.created', 'collection.updated'].includes(
      strField(r, 'type'),
    )
  ) {
    fail('Invalid journal type')
  }
  const target = strField(r, 'target')
  if (!target) fail('Invalid journal target')
  checkLen(target, 160)
  uintField(r, 'timestamp')
  const sequence = uintField(r, 'sequence')
  if (sequence === 0) fail('Invalid sequence')
  verifyRecordSig(r, author, SIGNATURE_DOMAINS.journalEntry)
  return { key: eventId, revision: sequence, value: r }
}

function validateCommentRecord(p: DecodedParams, r: Obj): ValidatedRecord {
  keysAllowed(
    r,
    ['commentId', 'postId', 'authorId', 'content', 'revision', 'createdAt', 'deleted', 'signature'],
    ['parentId', 'attachment', 'updatedAt'],
  )
  if (strField(r, 'postId') !== p.args[0]) fail('Comment post mismatch')
  const author = strField(r, 'authorId')
  if (!isPubKey(author)) fail('Invalid comment author')
  const commentId = strField(r, 'commentId')
  if (!isShortId(commentId)) fail('Invalid commentId')
  const content = strField(r, 'content')
  checkLen(content, 8192)
  const deleted = boolField(r, 'deleted')
  if (deleted && content !== '') fail('Deleted comment must not carry content')
  const parent = optStr(r, 'parentId')
  if (parent !== undefined && !isTokenText(parent, 1, 160)) fail('Invalid parentId')
  if (hasOwn(r, 'attachment')) checkObjectBudget(r, 'attachment', 4096)
  const revision = uintField(r, 'revision')
  if (revision === 0) fail('Invalid revision')
  const created = uintField(r, 'createdAt')
  if (hasOwn(r, 'updatedAt')) {
    const updated = uintField(r, 'updatedAt')
    if (updated < created) fail('updatedAt before createdAt')
  }
  verifyRecordSig(r, author, SIGNATURE_DOMAINS.comment)
  return { key: `${author}/${commentId}`, revision, value: r }
}

function validateVoteRecord(p: DecodedParams, r: Obj): ValidatedRecord {
  keysAllowed(r, ['targetId', 'voterId', 'value', 'revision', 'signature'])
  if (strField(r, 'targetId') !== p.args[0]) fail('Vote target mismatch')
  const voter = strField(r, 'voterId')
  if (!isPubKey(voter)) fail('Invalid voterId')
  const value = intField(r, 'value')
  if (![-1, 0, 1].includes(value)) fail('Invalid vote value')
  const revision = uintField(r, 'revision')
  if (revision === 0) fail('Invalid revision')
  if (voteShard(voter) !== p.args[1]) fail('Vote shard mismatch')
  verifyRecordSig(r, voter, SIGNATURE_DOMAINS.vote)
  return { key: voter, revision, value: r }
}

function validateViewRecord(p: DecodedParams, r: Obj): ValidatedRecord {
  keysAllowed(r, [
    'viewId',
    'postId',
    'viewerId',
    'viewedAt',
    'epoch',
    'shard',
    'segment',
    'revision',
    'signature',
  ])
  if (
    strField(r, 'postId') !== p.args[0] ||
    strField(r, 'epoch') !== p.args[1] ||
    strField(r, 'shard') !== p.args[2] ||
    strField(r, 'segment') !== p.args[3]
  ) {
    fail('View scope mismatch')
  }
  const viewId = strField(r, 'viewId')
  if (!isTokenText(viewId, 1, 64)) fail('Invalid viewId')
  const viewer = strField(r, 'viewerId')
  if (!isPubKey(viewer)) fail('Invalid viewerId')
  uintField(r, 'viewedAt')
  const revision = uintField(r, 'revision')
  if (revision === 0) fail('Invalid revision')
  if (viewShard(viewId) !== p.args[2]) fail('View shard mismatch')
  verifyRecordSig(r, viewer, SIGNATURE_DOMAINS.view)
  return { key: viewId, revision, value: r }
}

function validateSocialRecord(p: DecodedParams, r: Obj): ValidatedRecord {
  keysAllowed(r, ['userId', 'relation', 'targetType', 'targetId', 'active', 'revision', 'signature'])
  const user = p.args[0]
  if (strField(r, 'userId') !== user) fail('Social edge user mismatch')
  const relation = strField(r, 'relation')
  if (!['follow', 'block', 'mute'].includes(relation)) fail('Invalid social relation')
  const targetType = strField(r, 'targetType')
  const targetId = strField(r, 'targetId')
  if (targetType === 'user') {
    if (!isPubKey(targetId)) fail('Invalid follow user target')
  } else if (targetType === 'tag') {
    if (!isTag(targetId)) fail('Invalid follow tag target')
  } else {
    fail('Invalid social target type')
  }
  boolField(r, 'active')
  const revision = uintField(r, 'revision')
  if (revision === 0) fail('Invalid revision')
  if (socialShard(targetType as 'user' | 'tag', targetId, relation as any) !== p.args[1]) fail('Social shard mismatch')
  verifyRecordSig(r, user, SIGNATURE_DOMAINS.socialEdge)
  return { key: `${relation}/${targetType}/${targetId}`, revision, value: r }
}

function validateNotificationRecord(p: DecodedParams, r: Obj): ValidatedRecord {
  keysAllowed(r, [
    'eventId',
    'recipientId',
    'senderId',
    'type',
    'targetId',
    'createdAt',
    'revision',
    'signature',
  ])
  if (strField(r, 'recipientId') !== p.args[0]) fail('Notification recipient mismatch')
  const sender = strField(r, 'senderId')
  if (!isPubKey(sender)) fail('Invalid senderId')
  const eventId = strField(r, 'eventId')
  if (!isTokenText(eventId, 1, 128)) fail('Invalid eventId')
  if (!['comment', 'reply', 'mention', 'follow', 'message'].includes(strField(r, 'type')))
    fail('Invalid notification type')
  const target = strField(r, 'targetId')
  if (!isTokenText(target, 1, 160)) fail('Invalid notification targetId')
  uintField(r, 'createdAt')
  const revision = uintField(r, 'revision')
  if (revision === 0) fail('Invalid revision')
  verifyRecordSig(r, sender, SIGNATURE_DOMAINS.notification)
  return { key: `${sender}/${eventId}`, revision, value: r }
}

function validatePrivateRecord(p: DecodedParams, r: Obj): ValidatedRecord {
  keysAllowed(r, ['messageId', 'senderId', 'recipientId', 'ciphertext', 'createdAt', 'revision', 'signature'])
  if (strField(r, 'recipientId') !== p.args[0]) fail('Private message recipient mismatch')
  const sender = strField(r, 'senderId')
  if (!isPubKey(sender)) fail('Invalid senderId')
  const messageId = strField(r, 'messageId')
  if (!isTokenText(messageId, 1, 128)) fail('Invalid messageId')
  const ct = strField(r, 'ciphertext')
  if (!isB64uString(ct, 24, 100_000) || Math.floor((ct.length * 3) / 4) < 16) fail('Invalid ciphertext')
  uintField(r, 'createdAt')
  const revision = uintField(r, 'revision')
  if (revision === 0) fail('Invalid revision')
  verifyRecordSig(r, sender, SIGNATURE_DOMAINS.privateMessage)
  return { key: `${sender}/${messageId}`, revision, value: r }
}

function validateModerationRecord(p: DecodedParams, r: Obj): ValidatedRecord {
  keysAllowed(r, ['recordId', 'actorId', 'kind', 'targetId', 'revision', 'createdAt', 'signature'], [
    'label',
    'reason',
    'action',
  ])
  const actor = strField(r, 'actorId')
  if (!isPubKey(actor)) fail('Invalid actorId')
  const recordId = strField(r, 'recordId')
  if (!isTokenText(recordId, 1, 128)) fail('Invalid recordId')
  const kind = strField(r, 'kind')
  const target = strField(r, 'targetId')
  if (!isTokenText(target, 1, 160)) fail('Invalid targetId')
  if (kind === 'label') {
    if (actor !== p.args[0] || hasOwn(r, 'action')) fail('Invalid moderation label record')
    const label = optStr(r, 'label')
    if (label === undefined || !isTag(label)) fail('Invalid label')
  } else if (kind === 'report') {
    if (hasOwn(r, 'action')) fail('Report must not carry action')
    const label = optStr(r, 'label')
    if (label !== undefined && !isTag(label)) fail('Invalid report label')
    const reason = optStr(r, 'reason')
    if (reason !== undefined) checkLen(reason, 512)
  } else if (kind === 'filter') {
    if (actor !== p.args[0]) fail('Only the policy provider may publish filters')
    const action = optStr(r, 'action')
    if (action === undefined || !['hide', 'warn', 'blur'].includes(action)) fail('Invalid filter action')
    const label = optStr(r, 'label')
    if (label !== undefined && !isTag(label)) fail('Invalid filter label')
    const reason = optStr(r, 'reason')
    if (reason !== undefined) checkLen(reason, 512)
  } else {
    fail('Invalid moderation kind')
  }
  uintField(r, 'createdAt')
  const revision = uintField(r, 'revision')
  if (revision === 0) fail('Invalid revision')
  verifyRecordSig(r, actor, SIGNATURE_DOMAINS.moderationRecord)
  return { key: `${actor}/${recordId}`, revision, value: r }
}

function validatePublicFeedRecord(p: DecodedParams, r: Obj): ValidatedRecord {
  keysAllowed(
    r,
    [
      'day',
      'shard',
      'postId',
      'authorId',
      'title',
      'tags',
      'createdAt',
      'postRevision',
      'deleted',
      'revision',
      'signature',
    ],
    ['thumbnail'],
  )
  if (strField(r, 'day') !== p.args[0] || strField(r, 'shard') !== p.args[1]) fail('Public feed scope mismatch')
  const author = strField(r, 'authorId')
  if (!isPubKey(author)) fail('Invalid public feed author')
  if (publicFeedShard(author) !== p.args[1]) fail('Public feed shard mismatch')
  const postId = strField(r, 'postId')
  if (!isShortId(postId)) fail('Invalid public feed postId')
  checkLen(strField(r, 'title'), 256)
  const tags = strArray(r, 'tags', 16)
  for (const tag of tags) if (!isTag(tag)) fail('Invalid public feed tag')
  checkSortedUnique(tags)
  if (hasOwn(r, 'thumbnail')) checkObjectBudget(r, 'thumbnail', 4096)
  uintField(r, 'createdAt')
  if (uintField(r, 'postRevision') === 0) fail('Invalid postRevision')
  boolField(r, 'deleted')
  const revision = uintField(r, 'revision')
  if (revision === 0) fail('Invalid revision')
  verifyRecordSig(r, author, SIGNATURE_DOMAINS.publicFeedEntry)
  return { key: `${author}/${postId}`, revision, value: r }
}

export function validateRecordLog(p: DecodedParams, value: unknown): ValidatedRecord[] {
  const o = asObj(value)
  keysAllowed(o, ['version', 'kind', 'records'])
  if (uintField(o, 'version') !== 1) fail('Unsupported log version')
  if (strField(o, 'kind') !== p.kind) fail('Record log kind mismatch')
  const recordsRaw = field(o, 'records')
  if (!Array.isArray(recordsRaw)) fail('Invalid records')
  const out: ValidatedRecord[] = []
  let lastKey: string | null = null
  for (const rec of recordsRaw) {
    const r = asObj(rec, 'record')
    let validated: ValidatedRecord
    switch (p.kind) {
      case 'handle':
        validated = validateHandleRecord(p, r)
        break
      case 'journal':
        validated = validateJournalRecord(p, r)
        break
      case 'comment':
        validated = validateCommentRecord(p, r)
        break
      case 'vote':
        validated = validateVoteRecord(p, r)
        break
      case 'view':
        validated = validateViewRecord(p, r)
        break
      case 'social':
        validated = validateSocialRecord(p, r)
        break
      case 'notification':
        validated = validateNotificationRecord(p, r)
        break
      case 'private':
        validated = validatePrivateRecord(p, r)
        break
      case 'moderation':
        validated = validateModerationRecord(p, r)
        break
      case 'public-feed':
        validated = validatePublicFeedRecord(p, r)
        break
      default:
        fail('Not a record log kind')
    }
    if (lastKey !== null && !(lastKey < validated.key)) fail('Records must be sorted and unique')
    lastKey = validated.key
    out.push(validated)
  }
  return out
}

export function validateState(p: DecodedParams, value: unknown): number {
  if (RECORD_LOG_KINDS.has(p.kind)) {
    validateRecordLog(p, value)
    return 0
  }
  switch (p.kind) {
    case 'identity':
      return validateIdentity(p, value)
    case 'post':
      return validatePost(p, value)
    case 'collection':
      return validateCollection(p, value)
    case 'release':
      return validateRelease(p, value)
    case 'discovery':
      return validateDiscovery(p, value)
    default:
      fail('Unsupported contract kind')
  }
}

export interface DecodedState {
  params: DecodedParams
  value: Obj
  bytes: Uint8Array
}

export function parseAndValidateState(p: DecodedParams, bytes: Uint8Array, value?: unknown): Obj {
  if (bytes.length === 0 || bytes.length > CAPS[p.kind]) {
    throw new ProtocolError('TOO_LARGE', `${p.kind} state exceeds ${CAPS[p.kind]} bytes limit`)
  }
  const parsed = value ?? parseCanonicalJson(bytes)
  const o = asObj(parsed)
  validateState(p, o)
  return o
}

export function decodeState(paramsBytes: Uint8Array, stateBytes: Uint8Array): DecodedState {
  const p = parseParams(paramsBytes)
  const value = parseAndValidateState(p, stateBytes)
  return { params: p, value, bytes: stateBytes }
}

export function validateStateBytes(paramsBytes: Uint8Array, stateBytes: Uint8Array): boolean {
  try {
    decodeState(paramsBytes, stateBytes)
    return true
  } catch {
    return false
  }
}

// ---------- merge rules ----------

function statePrimary(p: DecodedParams, value: Obj): number {
  if (p.kind !== 'identity') return 0
  return uintField(value, 'deviceEpoch')
}

export function mergeSignedDocs(p: DecodedParams, statesBytes: Uint8Array[]): Uint8Array | null {
  let best: { primary: number; revision: number; bytes: Uint8Array } | null = null
  for (const bytes of statesBytes) {
    const value = parseAndValidateState(p, bytes)
    const revision = validateState(p, value)
    const primary = statePrimary(p, value)
    if (
      !best ||
      primary > best.primary ||
      (primary === best.primary &&
        (revision > best.revision ||
          (revision === best.revision && cmpBytes(bytes, best.bytes) > 0)))
    ) {
      best = { primary, revision, bytes }
    }
  }
  return best ? best.bytes : null
}

export function mergeRecordLogs(p: DecodedParams, values: Obj[]): Uint8Array {
  const merged = new Map<string, { revision: number; bytes: Uint8Array; value: Obj }>()
  for (const value of values) {
    for (const rec of validateRecordLog(p, value)) {
      const bytes = canonicalBytes(rec.value)
      const existing = merged.get(rec.key)
      if (existing) {
        if (existing.revision > rec.revision) continue
        if (existing.revision === rec.revision && cmpBytes(existing.bytes, bytes) >= 0) continue
      }
      merged.set(rec.key, { revision: rec.revision, bytes, value: rec.value })
    }
  }
  const records = [...merged.entries()]
    .sort(([a], [b]) => cmpBytes(enc.encode(a), enc.encode(b)))
    .map(([, entry]) => entry.value)
  const out = canonicalBytes({ version: 1, kind: p.kind, records })
  if (out.length > CAPS[p.kind]) {
    throw new ProtocolError('TOO_LARGE', `${p.kind} state exceeds ${CAPS[p.kind]} bytes limit`)
  }
  return out
}

/**
 * Mirror the Rust contract's update_state: merge current state with candidate
 * full states. Throws on malformed input; returns canonical merged state bytes.
 */
export function mergeStates(p: DecodedParams, current: Uint8Array | null, candidates: Uint8Array[]): Uint8Array {
  const values: Obj[] = []
  if (current && current.length) values.push(parseAndValidateState(p, current))
  const candidateValues: Obj[] = []
  const candidateBytes: Uint8Array[] = []
  for (const c of candidates) {
    candidateValues.push(parseAndValidateState(p, c))
    candidateBytes.push(c)
  }
  if (RECORD_LOG_KINDS.has(p.kind)) {
    if (!values.length && !candidateValues.length) fail('No state to merge')
    return mergeRecordLogs(p, [...values, ...candidateValues])
  }
  const allBytes = [...(current && current.length ? [current] : []), ...candidateBytes]
  const merged = mergeSignedDocs(p, allBytes)
  if (!merged) fail('No state to merge')
  return merged
}

export function stateBytes(value: unknown): Uint8Array {
  return canonicalBytes(value)
}

export function stateJson(value: unknown): string {
  return canonicalJson(value)
}

export function isRecordLogKind(kind: Kind): boolean {
  return RECORD_LOG_KINDS.has(kind)
}
