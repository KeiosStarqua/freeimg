export type Obj = Record<string, unknown>

export interface IdentityState {
  version: 1
  publicKey: string
  username: string
  displayName: string
  bio: string
  links: string[]
  avatar?: Obj
  banner?: Obj
  devices: { key: string; proof: string }[]
  deviceEpoch: number
  signer: string
  revision: number
  signature: string
}

export interface MediaItem {
  id: string
  reference: Obj
  kind: 'image' | 'gif' | 'video'
  width: number
  height: number
  caption?: string
  altText?: string
}

export interface PostState {
  version: 1
  postId: string
  authorId: string
  title: string
  description: string
  tags: string[]
  items: MediaItem[]
  visibility: 'public' | 'unlisted'
  status: 'active' | 'deleted'
  contentWarning?: string
  createdAt: number
  updatedAt: number
  revision: number
  signature: string
}

export interface DiscoveryEntry {
  postId: string
  authorId: string
  title: string
  tags: string[]
  thumbnail?: Obj
  createdAt: number
  postRevision: number
  scoreEstimate: number
}

export interface CommentRecord {
  commentId: string
  postId: string
  authorId: string
  content: string
  revision: number
  createdAt: number
  deleted: boolean
  parentId?: string
  attachment?: Obj
  updatedAt?: number
  signature: string
}

export interface VoteRecord {
  targetId: string
  voterId: string
  value: -1 | 0 | 1
  revision: number
  signature: string
}

export interface SocialEdgeRecord {
  userId: string
  relation: 'follow' | 'block' | 'mute'
  targetType: 'user' | 'tag'
  targetId: string
  active: boolean
  revision: number
  signature: string
}

export interface CollectionEntry {
  postId: string
  addedAt: number
  position: string
}

export interface CollectionState {
  version: 1
  collectionId: string
  owner: string
  name: string
  visibility: 'public' | 'unlisted' | 'private'
  entries: CollectionEntry[]
  description?: string
  encrypted?: { alg: 'aes-256-gcm'; nonce: string; ciphertext: string }
  revision: number
  signature: string
}

export interface NotificationRecord {
  eventId: string
  recipientId: string
  senderId: string
  type: 'comment' | 'reply' | 'mention' | 'follow' | 'message'
  targetId: string
  createdAt: number
  revision: number
  signature: string
}

export interface PrivateMessageRecord {
  messageId: string
  senderId: string
  recipientId: string
  ciphertext: string
  createdAt: number
  revision: number
  signature: string
}

export interface ModerationRecord {
  recordId: string
  actorId: string
  kind: 'label' | 'report' | 'filter'
  targetId: string
  revision: number
  createdAt: number
  label?: string
  reason?: string
  action?: 'hide' | 'warn' | 'blur'
  signature: string
}

export interface JournalEntry {
  authorId: string
  eventId: string
  type: 'post.created' | 'post.updated' | 'post.deleted' | 'comment.created' | 'collection.updated'
  target: string
  timestamp: number
  sequence: number
  signature: string
}

export interface HandleClaim {
  handle: string
  owner: string
  identityId: string
  revision: number
  signature: string
}

export interface ReleaseState {
  version: 1
  protocol: string
  authority: string
  currentVersion: number
  wasmHash: string
  migrations: { from: number; to: number; wasmHash: string }[]
  revision: number
  signature: string
}

export interface PublicFeedRecord {
  day: string
  shard: string
  postId: string
  authorId: string
  title: string
  tags: string[]
  thumbnail?: Obj
  createdAt: number
  postRevision: number
  deleted: boolean
  revision: number
  signature: string
}

export interface DiscoveryState {
  version: 1
  index: 'latest' | 'trending' | 'top' | 'tag' | 'search'
  publisher: string
  bucket: string
  shard: string
  entries: DiscoveryEntry[]
  revision: number
  signature: string
}

export interface CollectionSummary {
  id: string
  name: string
  visibility: 'public' | 'unlisted' | 'private'
  description?: string
}
