#!/usr/bin/env node
// Freeimg CLI: FreeMedia upload/download, social protocol commands and FreeMedia Keeper.
import { access, readFile, rm, writeFile } from 'node:fs/promises'
import { basename, resolve } from 'node:path'
import {
  DEFAULT_BASE_URL,
  FREEIMG_CONTEXT,
  shareUrl,
  socialMediaContext,
  stableUrl,
  uploadPublicImage,
} from '@freeimg/core'
import { b64uEncode, keyPairFromSeed, randomBytes } from '@freeimg/protocol'
import { parseArgs, listArg, stringArg } from './args.ts'
import {
  knownPublishers,
  loadCollectionIds,
  loadLocalList,
  rememberCollection,
  setLocalListItem,
} from './config.ts'
import {
  defaultKeyFile,
  generateIdentityKey,
  loadKeyFile,
  loadKeyFileData,
  parseSeedInput,
  saveKeyFile,
  saveKeyFileData,
} from './keyfile.ts'
import { imageDimensions } from './image.ts'
import { runKeeperCommand } from './keeper-cli.ts'
import { outboxPath, readSentMessages, saveSentMessage } from './outbox.ts'
import { filePrekeyStoreFor } from './prekeys.ts'
import { makeMedia, makeSocial } from './media.ts'
import { loadReferenceInput } from './reference.ts'
import {
  addCommentAuto,
  addToCollection,
  castVoteValue,
  claimHandleOp,
  createCollection,
  createImagePost,
  deletePost,
  editCollection,
  editCommentByRef,
  editPost,
  filterTarget,
  getPost,
  labelTarget,
  listCollections,
  listComments,
  loadAuthorFeed,
  loadFeed,
  loadFollowingFeed,
  loadGlobalFeed,
  moderateFeed,
  notifyCommentBestEffort,
  parsePostRef,
  parseTagsInput,
  publishIdentityWithUsername,
  publishProfileUpdate,
  publishReleaseRecord,
  readModerationSummary,
  readOwnMessages,
  readOwnNotifications,
  readRecentJournal,
  readReleaseRecord,
  readPostViews,
  readTallyForPost,
  recordPostView,
  reportTarget,
  resolveHandleQuery,
  resolveRecipient,
  resolveReleaseFrom,
  searchFeed,
  sendNotificationBestEffort,
  sendPrivateMessageBestEffort,
  setEdge,
  toggleBookmark,
  uploadImageForSocial,
  validateReferenceBudget,
} from './social-ops.ts'

const MIME: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
}

function imageMime(path: string): string {
  const ext = (path.split('.').pop() || '').toLowerCase()
  const mime = MIME[ext]
  if (!mime) throw new Error('Unsupported image extension (use png, jpg, jpeg, webp or gif)')
  return mime
}

function vaultPassphrase(args: any): string | undefined {
  const value = stringArg(args, 'passphrase')
  if (typeof value === 'string' && value) return value
  return process.env.FREEIMG_VAULT_PASSPHRASE || process.env.FREEIMG_PASSPHRASE || undefined
}

async function uploadIdentityImage(
  fm: any,
  key: any,
  path: string,
  kind: 'avatar' | 'banner',
) {
  const bytes = new Uint8Array(await readFile(path))
  const mime = imageMime(path)
  const dims = imageDimensions(bytes, mime)
  const out = await uploadPublicImage(
    fm,
    { name: `${kind}-${basename(path)}`, mime, bytes, width: dims.width, height: dims.height },
    { context: socialMediaContext(key.publicKeyHex) },
  )
  validateReferenceBudget(out.reference, 4096)
  return out.reference as Record<string, unknown>
}

function printFeed(items: any[], asJson: boolean) {
  if (asJson) {
    console.log(JSON.stringify(items.map(({ entry, post }) => ({ entry, post })), null, 2))
    return
  }
  if (!items.length) {
    console.log('No posts.')
    return
  }
  for (const { entry, post } of items) {
    console.log(
      `${post.authorId}:${post.postId} ${post.title || '(untitled)'} [${(post.tags || []).join(',')}] score=${entry.scoreEstimate ?? 0}`,
    )
  }
}

function usage() {
  console.log(`Freeimg CLI
  freeimg upload <image> [--peer-port 7509] [--base ${DEFAULT_BASE_URL}] [--name name]
  freeimg download <share-url|token|reference.json> [--out file] [--peer-port 7509]
  freeimg identity new [--username u] [--passphrase p] [--key-file path]
  freeimg identity show [--key-file path] [--passphrase p]
  freeimg identity import <seed> [--username u] [--passphrase p] [--key-file path]
  freeimg identity update [--username u] [--display-name d] [--bio b] [--links a,b] [--link url] [--avatar path|none] [--banner path|none]
  freeimg identity export-recovery [--passphrase p]
  freeimg identity devices list | add | revoke <devicePubKey>
  freeimg identity reset --yes
  freeimg post <image> [--title t] [--description d] [--tags a,b] [--visibility public|unlisted] [--content-warning w] [--key-file path]
  freeimg post show <postRef|authorId postId>
  freeimg post edit <postRef> [--title t] [--description d] [--tags a,b] [--visibility public|unlisted] [--content-warning w]
  freeimg post delete <postRef>
  freeimg feed latest|trending|top [--source publisher]... [--limit n] [--json]
  freeimg feed tag <tag> [--source publisher]... [--limit n] [--json]
  freeimg feed global [--days n] [--limit n] [--json]
  freeimg feed following [--limit n] [--json]
  freeimg feed profile <pubkey|@handle> [--limit n] [--json]
  freeimg feed library [--limit n] [--json]
  freeimg journal [--user pubkey] [--months n] [--json]
  freeimg comments <postRef> [--order new|old|top|best]
  freeimg comment <postRef> <text> [--parent authorId:commentId] [--image path]
  freeimg comment edit <postRef> <authorId:commentId> <text>
  freeimg comment delete <postRef> <authorId:commentId>
  freeimg vote <postRef> up|down|clear [--comment authorId:commentId]
  freeimg tally <postRef> [--comment authorId:commentId]
  freeimg view record <postRef> [--time <ms>]
  freeimg view show <postRef>
  freeimg follow <pubkey|@handle> | unfollow <pubkey|@handle> | mute <pubkey|@handle> | unmute <pubkey|@handle> | block <pubkey|@handle> | unblock <pubkey|@handle>
  freeimg following | blocked | muted [--json]
  freeimg tags follow <tag> | tags unfollow <tag> | tags list
  freeimg handle claim <handle> | handle resolve <handle[~suffix]>
  freeimg collection create <name> [--visibility public|unlisted|private] [--id id] [--description d]
  freeimg collection list [--ids a,b] [--json]
  freeimg collection add <id> <postRef> | collection remove <id> <postRef>
  freeimg collection edit <id> [--name n] [--description d] [--visibility public|unlisted|private]
  freeimg bookmark <postRef>
  freeimg message send <recipient pubkey|@handle> <text>
  freeimg inbox [--json]
  freeimg notify send <recipient pubkey|@handle> <type> <target> | notifications
  freeimg moderation report <providerId> <targetId> <reason> [--label l]
  freeimg moderation label <providerId> <targetId> <label>
  freeimg moderation filter <providerId> <targetId> hide|warn|blur [--label l] [--reason r]
  freeimg moderation show <providerId>
  freeimg moderators add|remove <pubkey> | moderators list
  freeimg publishers add|remove <pubkey> | publishers list
  freeimg release show <protocol> [--authority pubkey] [--from version] [--json]
  freeimg release publish <protocol> --current-version n --wasm-hash hex [--migrations json|@file]
  freeimg search <query> [--source publisherPubKey]... [--limit n] [--json]
  freeimg keeper <track|list|check|repair|backup|daemon> ... (see "freeimg keeper --help")

Common options: --peer-port (default FREENET_PORT/7509), --key-file (default FREEIMG_KEY_FILE or ~/.config/freeimg/identity.json)
Vault passphrase: --passphrase or FREEIMG_VAULT_PASSPHRASE`)
}


async function fileExists(path: string): Promise<boolean> {
  return access(path).then(
    () => true,
    () => false,
  )
}

async function run() {
  const args = parseArgs(process.argv.slice(2))
  const command = args._[0]
  const peerPort = Number(stringArg(args, 'peer-port') || process.env.FREENET_PORT || 7509)
  if (!Number.isFinite(peerPort) || peerPort <= 0) throw new Error('Invalid --peer-port')

  if (command === 'keeper' && (args.help || !args._[1])) {
    await runKeeperCommand(args, peerPort)
    return
  }
  if (!command || args.help) {
    usage()
    process.exit(command ? 0 : 1)
  }

  const keyFile = stringArg(args, 'key-file') || defaultKeyFile()

  async function withSocial<T>(fn: (social: any) => Promise<T>): Promise<T> {
    const { social, close } = await makeSocial(peerPort)
    try {
      return await fn(social)
    } finally {
      close()
    }
  }

  async function withMedia<T>(fn: (fm: any) => Promise<T>, opts: any = {}): Promise<T> {
    const { fm, close } = await makeMedia(peerPort, opts)
    try {
      return await fn(fm)
    } finally {
      close()
    }
  }

  if (command === 'upload') {
    const input = args._[1]
    if (!input) throw new Error('Missing image path')
    const bytes = new Uint8Array(await readFile(input))
    const name = stringArg(args, 'name') || basename(input)
    const mime = imageMime(input)
    await withMedia(async (fm) => {
      const out = await uploadPublicImage(fm, { name, mime, bytes, width: null, height: null })
      const url = shareUrl(out.reference, stringArg(args, 'base') || DEFAULT_BASE_URL)
      console.log(`Uploaded ${name} (${bytes.length} bytes)`)
      console.log('Share: ' + url)
      console.log('Reference: ' + JSON.stringify(out.reference))
    })
    return
  }

  if (command === 'download') {
    const input = args._[1]
    if (!input) throw new Error('Missing share link, token or reference')
    const reference = await loadReferenceInput(input)
    await withMedia(async (fm) => {
      const out = await fm.download(reference, FREEIMG_CONTEXT)
      const target = resolve(stringArg(args, 'out') || basename(out.manifest.name || 'image'))
      await writeFile(target, out.bytes, { mode: 0o600 })
      console.log(`Saved ${out.bytes.length} bytes to ${target}`)
    })
    return
  }

  if (command === 'identity') {
    const sub = args._[1]
    if (sub === 'new') {
      if (await fileExists(keyFile)) {
        throw new Error(`Key file already exists: ${resolve(keyFile)} (use identity import or remove it first)`)
      }
      const key = generateIdentityKey()
      const passphrase = vaultPassphrase(args)
      await saveKeyFile(keyFile, key.secretKey, passphrase ? { passphrase } : {})
      const username = stringArg(args, 'username')
      if (username !== undefined) {
        await withSocial((social) => publishIdentityWithUsername(social, key, username))
      }
      console.log(`Public key: ${key.publicKeyHex}`)
      if (username !== undefined) console.log(`Identity: @${username}`)
      console.log(`Key file: ${resolve(keyFile)}${passphrase ? ' (encrypted vault)' : ''}`)
      return
    }
    if (sub === 'show') {
      const key = await loadKeyFile(keyFile, vaultPassphrase(args))
      console.log(`Public key: ${key.publicKeyHex}`)
      await withSocial(async (social) => {
        const state: any = await social.readIdentity(key.publicKeyHex)
        if (!state) {
          console.log('Identity state: not found')
          return
        }
        console.log(`Username: ${state.username}`)
        if (state.displayName) console.log(`Display name: ${state.displayName}`)
        if (state.bio) console.log(`Bio: ${state.bio}`)
        if (Array.isArray(state.links) && state.links.length) console.log(`Links: ${state.links.join(', ')}`)
        if (state.avatar) console.log('Avatar: set')
        if (state.banner) console.log('Banner: set')
        if (Array.isArray(state.devices) && state.devices.length)
          console.log(`Devices: ${state.devices.map((d: any) => d.key).join(', ')}`)
        console.log(`Revision: ${state.revision}`)
      })
      return
    }
    if (sub === 'import') {
      const seedInput = args._[2]
      if (!seedInput) throw new Error('Missing recovery seed (64 hex or 43 base64url characters)')
      const seed = parseSeedInput(seedInput)
      const key = keyPairFromSeed(seed)
      const passphrase = vaultPassphrase(args)
      await saveKeyFile(keyFile, seed, passphrase ? { passphrase } : {})
      const username = stringArg(args, 'username')
      if (username !== undefined) {
        await withSocial((social) => publishIdentityWithUsername(social, key, username))
      }
      console.log(`Public key: ${key.publicKeyHex}`)
      console.log(`Key file: ${resolve(keyFile)}${passphrase ? ' (encrypted vault)' : ''}`)
      return
    }
    if (sub === 'update') {
      const key = await loadKeyFile(keyFile, vaultPassphrase(args))
      const input: any = {}
      if ('username' in args) input.username = stringArg(args, 'username')
      if ('display-name' in args) input.displayName = stringArg(args, 'display-name') ?? ''
      if ('bio' in args) input.bio = stringArg(args, 'bio') ?? ''
      if ('links' in args) input.links = (stringArg(args, 'links') ?? '').split(',').map((s) => s.trim()).filter(Boolean)
      if ('link' in args) {
        let current: string[] = input.links
        if (!current) {
          const prev: any = await withSocial((social) => social.readIdentity(key.publicKeyHex))
          current = Array.isArray(prev?.links) ? prev.links : []
        }
        input.links = [...current, ...listArg(args, 'link')]
      }
      const avatarArg = stringArg(args, 'avatar')
      const bannerArg = stringArg(args, 'banner')
      if (avatarArg === 'none') input.avatar = null
      if (bannerArg === 'none') input.banner = null
      if ((avatarArg && avatarArg !== 'none') || (bannerArg && bannerArg !== 'none')) {
        await withMedia(async (fm) => {
          if (avatarArg && avatarArg !== 'none') input.avatar = await uploadIdentityImage(fm, key, avatarArg, 'avatar')
          if (bannerArg && bannerArg !== 'none') input.banner = await uploadIdentityImage(fm, key, bannerArg, 'banner')
        })
      }
      if (!Object.keys(input).length)
        throw new Error('No profile changes provided (use --username, --display-name, --bio, --links, --avatar, --banner)')
      const state = await withSocial((social) => publishProfileUpdate(social, key, input))
      console.log(`Updated profile revision ${state.revision}`)
      if (state.username) console.log(`Username: @${state.username}`)
      if (state.displayName) console.log(`Display name: ${state.displayName}`)
      if (state.bio) console.log(`Bio: ${state.bio}`)
      if (state.avatar) console.log('Avatar: set')
      if (state.banner) console.log('Banner: set')
      return
    }
    if (sub === 'export-recovery') {
      const data = await loadKeyFileData(keyFile, vaultPassphrase(args))
      console.log(b64uEncode(data.seed))
      return
    }
    if (sub === 'devices') {
      const action = args._[2]
      const passphrase = vaultPassphrase(args)
      const data = await loadKeyFileData(keyFile, passphrase)
      if (action === 'list') {
        if (!data.devices.length) {
          console.log('No device keys.')
          return
        }
        for (const device of data.devices) console.log(`${device.pub}`)
        return
      }
      if (action === 'add') {
        const seed = randomBytes(32)
        const deviceKey = keyPairFromSeed(seed)
        await withSocial((social) => social.grantDevice(data.key, data.key.publicKeyHex, deviceKey.publicKeyHex))
        data.devices = [...data.devices, { seed: b64uEncode(seed), pub: deviceKey.publicKeyHex }]
        await saveKeyFileData(keyFile, data)
        console.log(`Device key: ${deviceKey.publicKeyHex}`)
        return
      }
      if (action === 'revoke') {
        const devicePub = args._[3]
        if (!devicePub) throw new Error('Usage: identity devices revoke <devicePubKey>')
        if (!/^[0-9a-f]{64}$/.test(devicePub)) throw new Error('Invalid device public key')
        await withSocial((social) => social.revokeDevice(data.key, data.key.publicKeyHex, devicePub))
        data.devices = data.devices.filter((d) => d.pub !== devicePub)
        await saveKeyFileData(keyFile, data)
        console.log(`Revoked device key: ${devicePub}`)
        return
      }
      throw new Error('Usage: identity devices list|add|revoke <devicePubKey>')
    }
    if (sub === 'reset') {
      if (!args.yes) throw new Error('Refusing to delete the identity key file without --yes')
      await rm(resolve(keyFile), { force: true })
      console.log(`Removed key file: ${resolve(keyFile)}`)
      return
    }
    throw new Error('Usage: identity new|show|import|update|export-recovery|devices|reset ...')
  }

  if (command === 'post') {
    const sub = args._[1]
    if (sub === 'show') {
      const ref = args._[2]
      if (!ref) throw new Error('Missing postRef')
      const state = await withSocial((social) => getPost(social, ref, args._[3]))
      if (!state) throw new Error('Post not found')
      console.log(JSON.stringify(state, null, 2))
      return
    }
    if (sub === 'edit') {
      const ref = args._[2]
      if (!ref) throw new Error('Missing postRef')
      const key = await loadKeyFile(keyFile, vaultPassphrase(args))
      const changes: Record<string, any> = {}
      if ('title' in args) changes.title = stringArg(args, 'title') ?? ''
      if ('description' in args) changes.description = stringArg(args, 'description') ?? ''
      if ('tags' in args) changes.tags = parseTagsInput(stringArg(args, 'tags') ?? '')
      if ('visibility' in args) changes.visibility = stringArg(args, 'visibility')
      if ('content-warning' in args) changes.contentWarning = stringArg(args, 'content-warning') ?? ''
      const state = await withSocial((social) => editPost(social, key, ref, changes))
      const link = stableUrl(
        { name: 'post', authorId: key.publicKeyHex, postId: state.postId },
        stringArg(args, 'base') || DEFAULT_BASE_URL,
      )
      console.log(`Updated post ${state.postId}`)
      console.log('Link: ' + link)
      return
    }
    if (sub === 'delete') {
      const ref = args._[2]
      if (!ref) throw new Error('Missing postRef')
      const key = await loadKeyFile(keyFile, vaultPassphrase(args))
      await withSocial((social) => deletePost(social, key, ref))
      console.log(`Deleted post ${ref}`)
      return
    }
    const input = args._[1]
    if (!input) throw new Error('Missing image path')
    const key = await loadKeyFile(keyFile, vaultPassphrase(args))
    const bytes = new Uint8Array(await readFile(input))
    const mime = imageMime(input)
    const name = stringArg(args, 'name') || basename(input)
    const title = stringArg(args, 'title') ?? ''
    const description = stringArg(args, 'description')
    const tags = parseTagsInput(stringArg(args, 'tags'))
    const visibility = (stringArg(args, 'visibility') || 'public') as 'public' | 'unlisted'
    const contentWarning = stringArg(args, 'content-warning')
    const { social, close: closeSocial } = await makeSocial(peerPort)
    const { fm, close: closeMedia } = await makeMedia(peerPort)
    try {
      const out = await createImagePost(social, key, fm, {
        image: { name, mime, bytes },
        title,
        description,
        tags,
        visibility,
        contentWarning,
      })
      const base = stringArg(args, 'base') || DEFAULT_BASE_URL
      const link = stableUrl({ name: 'post', authorId: key.publicKeyHex, postId: out.postId }, base)
      console.log(`Uploaded ${name} (${bytes.length} bytes)`)
      console.log(`Post: ${out.postId}`)
      console.log('Link: ' + link)
    } finally {
      closeMedia()
      closeSocial()
    }
    return
  }

  if (command === 'feed') {
    const mode = args._[1] || 'latest'
    const limit = Number(stringArg(args, 'limit') || 36)
    if (!Number.isInteger(limit) || limit < 1) throw new Error('Invalid --limit')
    const asJson = Boolean(args.json)
    const key = await loadKeyFile(keyFile, vaultPassphrase(args))
    const blocked = await loadLocalList('blocked')
    const muted = await loadLocalList('muted')
    const moderators = await loadLocalList('moderators')
    let publishers = listArg(args, 'source')
    if (!publishers.length) publishers = await knownPublishers(key.publicKeyHex)
    const opts = { blocked, muted }
    const items = await withSocial(async (social) => {
      let list: any[]
      if (['latest', 'trending', 'top'].includes(mode)) {
        list = await loadFeed(social, publishers, mode as any, 'all', limit, opts)
      } else if (mode === 'global') {
        const days = Number(stringArg(args, 'days') || 2)
        if (!Number.isInteger(days) || days < 1) throw new Error('Invalid --days')
        list = await loadGlobalFeed(social, limit, days, opts)
      } else if (mode === 'tag') {
        const tag = args._[2]
        if (!tag || !/^[a-z0-9_-]{1,32}$/.test(tag)) throw new Error('Usage: feed tag <tag>')
        list = await loadFeed(social, publishers, 'tag', tag, limit, opts)
      } else if (mode === 'following') {
        const following = await loadLocalList('following')
        const tags = await loadLocalList('followingTags')
        list = await loadFollowingFeed(social, { following, tags, publishers, limit }, opts)
      } else if (mode === 'profile') {
        const target = args._[2]
        if (!target) throw new Error('Usage: feed profile <pubkey|@handle>')
        const authorId = /^[0-9a-f]{64}$/.test(target) ? target : await resolveRecipient(social, target)
        list = await loadAuthorFeed(social, authorId, limit, opts)
      } else if (mode === 'library') {
        list = await loadAuthorFeed(social, key.publicKeyHex, limit, opts)
      } else {
        throw new Error('Usage: feed latest|trending|top|tag <tag>|global|following|profile <id>|library')
      }
      return moderateFeed(social, list, moderators)
    })
    printFeed(items, asJson)
    return
  }

  if (command === 'journal') {
    const months = Number(stringArg(args, 'months') || 3)
    if (!Number.isInteger(months) || months < 1) throw new Error('Invalid --months')
    let user = stringArg(args, 'user')
    if (!user) user = (await loadKeyFile(keyFile, vaultPassphrase(args))).publicKeyHex
    if (!/^[0-9a-f]{64}$/.test(user)) throw new Error('Invalid --user public key')
    const records = await withSocial((social) => readRecentJournal(social, user, months))
    if (args.json) {
      console.log(JSON.stringify(records, null, 2))
      return
    }
    if (!records.length) {
      console.log('No journal entries.')
      return
    }
    for (const r of records) console.log(`${r.timestamp} ${r.type} ${r.target}`)
    return
  }

  if (command === 'comments') {
    const ref = args._[1]
    if (!ref) throw new Error('Missing postRef')
    const { authorId, postId } = parsePostRef(ref)
    void authorId
    const order = (stringArg(args, 'order') || 'old') as 'new' | 'old' | 'top' | 'best'
    if (!['new', 'old', 'top', 'best'].includes(order)) throw new Error('Invalid --order')
    const comments = await withSocial((social) => listComments(social, postId, order))
    if (!comments.length) {
      console.log('No comments.')
      return
    }
    for (const c of comments) {
      const parent = c.parentId ? ` (reply to ${c.parentId})` : ''
      const deleted = c.deleted ? ' [deleted]' : ''
      console.log(`${c.createdAt} ${c.authorId}:${c.commentId}${parent}${deleted}: ${c.content}`)
    }
    return
  }

  if (command === 'comment') {
    const sub = args._[1]
    if (sub === 'edit') {
      const ref = args._[2]
      const commentRef = args._[3]
      const text = args._.slice(4).join(' ')
      if (!ref || !commentRef) throw new Error('Usage: comment edit <postRef> <authorId:commentId> <text>')
      const key = await loadKeyFile(keyFile, vaultPassphrase(args))
      await withSocial((social) => editCommentByRef(social, key, ref, commentRef, { content: text }))
      console.log(`Edited comment ${commentRef}`)
      return
    }
    if (sub === 'delete') {
      const ref = args._[2]
      const commentRef = args._[3]
      if (!ref || !commentRef) throw new Error('Usage: comment delete <postRef> <authorId:commentId>')
      const key = await loadKeyFile(keyFile, vaultPassphrase(args))
      await withSocial((social) => editCommentByRef(social, key, ref, commentRef, { deleted: true }))
      console.log(`Deleted comment ${commentRef}`)
      return
    }
    const ref = args._[1]
    const text = args._[2]
    if (!ref || text === undefined) throw new Error('Usage: comment <postRef> <text> [--parent ...] [--image path]')
    const key = await loadKeyFile(keyFile, vaultPassphrase(args))
    const { authorId, postId } = parsePostRef(ref)
    const parentId = stringArg(args, 'parent')
    let attachment: Record<string, unknown> | undefined
    const imagePath = stringArg(args, 'image')
    if (imagePath) {
      const bytes = new Uint8Array(await readFile(imagePath))
      const mime = imageMime(imagePath)
      attachment = await withMedia(async (fm) => {
        const out = await uploadImageForSocial(fm, key, { name: basename(imagePath), mime, bytes })
        return out.reference
      })
    }
    const { record, warnings } = await withSocial(async (social) => {
      const record = await addCommentAuto(social, key, postId, {
        content: text,
        ...(parentId ? { parentId } : {}),
        ...(attachment ? { attachment } : {}),
      })
      const warnings = await notifyCommentBestEffort(social, key, authorId, postId, record)
      return { record, warnings }
    })
    console.log(`Comment: ${record.authorId}:${record.commentId}`)
    for (const warning of warnings) console.error(`Warning: failed ${warning}`)
    return
  }

  if (command === 'vote') {
    const ref = args._[1]
    const dir = args._[2]
    if (!ref || !dir) throw new Error('Usage: vote <postRef> up|down|clear [--comment authorId:commentId]')
    const value = dir === 'up' ? 1 : dir === 'down' ? -1 : dir === 'clear' ? 0 : null
    if (value === null) throw new Error('Vote must be up, down or clear')
    const commentRef = stringArg(args, 'comment')
    const key = await loadKeyFile(keyFile, vaultPassphrase(args))
    const result = await withSocial((social) =>
      castVoteValue(social, key, ref, value as -1 | 0 | 1, commentRef ? { commentRef } : {}),
    )
    console.log(`Vote: ${dir} on ${commentRef || ref} (revision ${(result as any).revision})`)
    return
  }

  if (command === 'tally') {
    const ref = args._[1]
    if (!ref) throw new Error('Missing postRef')
    const commentRef = stringArg(args, 'comment')
    const tally = await withSocial((social) =>
      readTallyForPost(social, ref, commentRef ? { commentRef } : {}),
    )
    console.log(JSON.stringify(tally))
    return
  }

  if (command === 'view') {
    const action = args._[1]
    const ref = args._[2]
    if (action === 'record') {
      if (!ref) throw new Error('Usage: view record <postRef> [--time <ms>]')
      const timeArg = stringArg(args, 'time')
      const viewedAt = timeArg === undefined ? undefined : Number(timeArg)
      if (viewedAt !== undefined && (!Number.isSafeInteger(viewedAt) || viewedAt < 0))
        throw new Error('Invalid --time')
      const result = await withSocial((social) =>
        recordPostView(social, ref, viewedAt === undefined ? {} : { viewedAt }),
      )
      console.log(`View recorded: ${result.viewId}`)
      return
    }
    if (action === 'show') {
      if (!ref) throw new Error('Usage: view show <postRef>')
      const tally = await withSocial((social) => readPostViews(social, ref))
      console.log(JSON.stringify(tally))
      return
    }
    throw new Error('Usage: view record <postRef> | view show <postRef>')
  }

  if (['follow', 'unfollow', 'mute', 'unmute', 'block', 'unblock'].includes(command)) {
    const targetArg = args._[1]
    if (!targetArg) throw new Error(`Missing target for ${command}`)
    const relation = command.startsWith('un') ? command.slice(2) : command
    const active = !command.startsWith('un')
    const key = await loadKeyFile(keyFile, vaultPassphrase(args))
    await withSocial(async (social) => {
      const target = /^[0-9a-f]{64}$/.test(targetArg) ? targetArg : await resolveRecipient(social, targetArg)
      await setEdge(social, key, relation as 'follow' | 'mute' | 'block', 'user', target, active)
      const listName = relation === 'follow' ? 'following' : relation === 'mute' ? 'muted' : 'blocked'
      await setLocalListItem(listName, target, active)
      console.log(`${relation} ${target} ${active ? 'on' : 'off'}`)
    })
    return
  }

  if (command === 'following' || command === 'blocked' || command === 'muted') {
    const values = await loadLocalList(command)
    if (args.json) {
      console.log(JSON.stringify(values, null, 2))
      return
    }
    if (!values.length) {
      console.log('None.')
      return
    }
    for (const value of values) console.log(value)
    return
  }

  if (command === 'tags') {
    const sub = args._[1]
    if (sub === 'list') {
      const values = await loadLocalList('followingTags')
      if (!values.length) {
        console.log('No followed tags.')
        return
      }
      for (const value of values) console.log(value)
      return
    }
    const tag = args._[2]
    if (!tag || !['follow', 'unfollow'].includes(sub)) throw new Error('Usage: tags follow|unfollow <tag> | tags list')
    const key = await loadKeyFile(keyFile, vaultPassphrase(args))
    await withSocial(async (social) => {
      await setEdge(social, key, 'follow', 'tag', tag, sub === 'follow')
    })
    await setLocalListItem('followingTags', tag, sub === 'follow')
    console.log(`tag ${tag} follow ${sub === 'follow' ? 'on' : 'off'}`)
    return
  }

  if (command === 'handle') {
    const sub = args._[1]
    const value = args._[2]
    if (!value) throw new Error('Usage: handle claim <handle> | handle resolve <handle[~suffix]>')
    if (sub === 'claim') {
      const key = await loadKeyFile(keyFile, vaultPassphrase(args))
      const record = await withSocial((social) => claimHandleOp(social, key, value))
      console.log(`Claimed @${record.handle} as ${record.handle}~${record.owner.slice(0, 4)} (${record.owner})`)
      return
    }
    if (sub === 'resolve') {
      const claim = await withSocial((social) => resolveHandleQuery(social, value))
      if (!claim) {
        console.log('Not found.')
        return
      }
      console.log(`@${claim.key} -> ${claim.owner} (revision ${claim.revision})`)
      return
    }
    throw new Error('Usage: handle claim <handle> | handle resolve <handle[~suffix]>')
  }

  if (command === 'collection') {
    const sub = args._[1]
    if (sub === 'create') {
      const name = args._[2]
      if (!name) throw new Error('Missing collection name')
      const key = await loadKeyFile(keyFile, vaultPassphrase(args))
      const visibility = (stringArg(args, 'visibility') || 'public') as 'public' | 'unlisted' | 'private'
      const id = stringArg(args, 'id')
      const description = stringArg(args, 'description')
      const out = await withSocial((social) =>
        createCollection(social, key, {
          name,
          visibility,
          ...(id !== undefined ? { id } : {}),
          ...(description !== undefined ? { description } : {}),
        }),
      )
      await rememberCollection(key.publicKeyHex, {
        id: out.id,
        name,
        visibility,
        ...(description ? { description } : {}),
      })
      console.log(`Collection: ${out.ref} (${visibility})`)
      return
    }
    if (sub === 'add' || sub === 'remove') {
      const id = args._[2]
      const ref = args._[3]
      if (!id || !ref) throw new Error(`Usage: collection ${sub} <id> <postRef>`)
      const key = await loadKeyFile(keyFile, vaultPassphrase(args))
      const result = await withSocial((social) =>
        addToCollection(social, key, id, ref, sub === 'add'),
      )
      console.log(result.changed
        ? `${sub === 'add' ? 'Added' : 'Removed'} ${ref} ${sub === 'add' ? 'to' : 'from'} ${id}`
        : `${ref} ${sub === 'add' ? 'already in' : 'not in'} ${id}`)
      return
    }
    if (sub === 'edit') {
      const id = args._[2]
      if (!id) throw new Error('Usage: collection edit <id> [--name n] [--description d] [--visibility v]')
      const key = await loadKeyFile(keyFile, vaultPassphrase(args))
      const changes: any = {}
      if ('name' in args) changes.name = stringArg(args, 'name') ?? ''
      if ('description' in args) changes.description = stringArg(args, 'description') ?? ''
      if ('visibility' in args) changes.visibility = stringArg(args, 'visibility')
      if (!Object.keys(changes).length) throw new Error('No collection changes provided')
      const existing = (await loadCollectionIds(key.publicKeyHex)).includes(id)
      if (!existing) throw new Error(`Unknown collection id: ${id}`)
      const result = await withSocial((social) => editCollection(social, key, id, changes))
      await rememberCollection(key.publicKeyHex, {
        id,
        name: result.state.name ?? '',
        visibility: result.state.visibility,
      })
      console.log(`Updated collection ${id} (revision ${result.state.revision})`)
      return
    }
    if (sub === 'delete') {
      throw new Error('Collections are immutable contracts; use "collection edit" to clear/rename or remove entries')
    }
    if (sub === 'list') {
      const key = await loadKeyFile(keyFile, vaultPassphrase(args))
      const idsArg = stringArg(args, 'ids')
      const ids = idsArg ? idsArg.split(',').map((s) => s.trim()).filter(Boolean) : await loadCollectionIds(key.publicKeyHex)
      const collections = await withSocial((social) => listCollections(social, key, ids))
      if (args.json) {
        console.log(JSON.stringify(collections, null, 2))
        return
      }
      if (!collections.length) {
        console.log('No collections.')
        return
      }
      for (const c of collections) console.log(`${c.id} ${c.visibility} ${c.name} (${c.entries.length} entries)`)
      return
    }
    throw new Error('Usage: collection create|list ...')
  }

  if (command === 'bookmark') {
    const ref = args._[1]
    if (!ref) throw new Error('Missing postRef')
    const { authorId, postId } = parsePostRef(ref)
    const key = await loadKeyFile(keyFile, vaultPassphrase(args))
    const added = await withSocial((social) => toggleBookmark(social, key, authorId, postId))
    await rememberCollection(key.publicKeyHex, { id: 'bookmarks', name: 'Bookmarks', visibility: 'private' })
    console.log(`${added ? 'Bookmarked' : 'Removed bookmark'} ${ref}`)
    return
  }

  if (command === 'message') {
    const sub = args._[1]
    if (sub !== 'send') throw new Error('Usage: message send <recipient pubkey|@handle> <text>')
    const recipientArg = args._[2]
    const text = args._.slice(3).join(' ')
    if (!recipientArg || !text) throw new Error('Usage: message send <recipient pubkey|@handle> <text>')
    const key = await loadKeyFile(keyFile, vaultPassphrase(args))
    const prekeyStore = filePrekeyStoreFor(keyFile, key.publicKeyHex)
    await withSocial(async (social) => {
      const recipientId = await resolveRecipient(social, recipientArg)
      const record = await sendPrivateMessageBestEffort(social, key, recipientId, text, { prekeyStore })
      await saveSentMessage(key, outboxPath(keyFile), record, text)
      console.log(`Sent message ${record.messageId} to ${recipientId}`)
    })
    return
  }

  if (command === 'inbox') {
    const key = await loadKeyFile(keyFile, vaultPassphrase(args))
    const prekeyStore = filePrekeyStoreFor(keyFile, key.publicKeyHex)
    const received = await withSocial((social) =>
      readOwnMessages(social, key, key.publicKeyHex, 6, { prekeyStore }),
    )
    const sent = await readSentMessages(key, outboxPath(keyFile))
    const entries = [
      ...received.map((item) => ({ ...item, direction: 'in' as const })),
      ...sent.map((item) => ({ ...item, direction: 'out' as const })),
    ].sort((a, b) => (b.record.createdAt ?? 0) - (a.record.createdAt ?? 0))
    if (args.json) {
      console.log(JSON.stringify(entries, null, 2))
      return
    }
    if (!entries.length) {
      console.log('No messages.')
      return
    }
    for (const item of entries) {
      if (item.direction === 'out') {
        console.log(`${item.record.createdAt} -> ${item.record.recipientId}: ${item.plaintext}`)
      } else {
        console.log(`${item.record.createdAt} ${item.record.senderId}: ${item.plaintext}`)
      }
    }
    return
  }

  if (command === 'notify') {
    const sub = args._[1]
    if (sub !== 'send') throw new Error('Usage: notify send <recipient> <type> <target>')
    const recipientArg = args._[2]
    const type = args._[3]
    const targetId = args._[4]
    if (!recipientArg || !type || !targetId)
      throw new Error('Usage: notify send <recipient> <type> <target>')
    if (!['comment', 'reply', 'mention', 'follow', 'message'].includes(type))
      throw new Error('Invalid notification type')
    const key = await loadKeyFile(keyFile, vaultPassphrase(args))
    await withSocial(async (social) => {
      const recipientId = await resolveRecipient(social, recipientArg)
      const ok = await sendNotificationBestEffort(social, key, recipientId, type as any, targetId)
      if (!ok) throw new Error('Failed to send notification')
      console.log(`Notification sent to ${recipientId}`)
    })
    return
  }

  if (command === 'notifications') {
    const key = await loadKeyFile(keyFile, vaultPassphrase(args))
    const records = await withSocial((social) => readOwnNotifications(social, key.publicKeyHex))
    if (!records.length) {
      console.log('No notifications.')
      return
    }
    for (const r of records)
      console.log(`${r.createdAt} ${r.type} from ${r.senderId} target ${r.targetId}`)
    return
  }

  if (command === 'moderation') {
    const sub = args._[1]
    if (sub === 'report') {
      const providerId = args._[2]
      const targetId = args._[3]
      const reason = args._.slice(4).join(' ')
      if (!providerId || !targetId || !reason)
        throw new Error('Usage: moderation report <providerId> <targetId> <reason> [--label l]')
      const key = await loadKeyFile(keyFile, vaultPassphrase(args))
      const record: any = await withSocial((social) =>
        reportTarget(social, key, providerId, targetId, reason, stringArg(args, 'label')),
      )
      console.log(`Reported ${targetId} to ${providerId} (${record.record.recordId})`)
      return
    }
    if (sub === 'label') {
      const providerId = args._[2]
      const targetId = args._[3]
      const label = args._[4]
      if (!providerId || !targetId || !label)
        throw new Error('Usage: moderation label <providerId> <targetId> <label>')
      const key = await loadKeyFile(keyFile, vaultPassphrase(args))
      const result: any = await withSocial((social) => labelTarget(social, key, providerId, targetId, label))
      await setLocalListItem('moderators', key.publicKeyHex, true)
      console.log(`Labeled ${targetId} as ${label} (${result.record.recordId})`)
      return
    }
    if (sub === 'filter') {
      const providerId = args._[2]
      const targetId = args._[3]
      const action = args._[4]
      if (!providerId || !targetId || !action)
        throw new Error('Usage: moderation filter <providerId> <targetId> hide|warn|blur')
      const key = await loadKeyFile(keyFile, vaultPassphrase(args))
      const result: any = await withSocial((social) =>
        filterTarget(social, key, providerId, targetId, action as any, {
          label: stringArg(args, 'label'),
          reason: stringArg(args, 'reason'),
        }),
      )
      await setLocalListItem('moderators', key.publicKeyHex, true)
      console.log(`Filter ${action} on ${targetId} (${result.record.recordId})`)
      return
    }
    if (sub === 'show') {
      const providerId = args._[2]
      if (!providerId) throw new Error('Usage: moderation show <providerId>')
      const out = await withSocial((social) => readModerationSummary(social, providerId))
      console.log(JSON.stringify(out.summary, null, 2))
      return
    }
    throw new Error('Usage: moderation report|label|filter|show ...')
  }

  if (command === 'moderators' || command === 'publishers') {
    const action = args._[1] || 'list'
    const listName = command === 'moderators' ? 'moderators' : 'publishers'
    if (action === 'list') {
      const values = await loadLocalList(listName)
      if (args.json) {
        console.log(JSON.stringify(values, null, 2))
        return
      }
      if (!values.length) {
        console.log('None.')
        return
      }
      for (const value of values) console.log(value)
      return
    }
    if (!['add', 'remove'].includes(action)) throw new Error(`Usage: ${command} add|remove <pubkey> | ${command} list`)
    const id = args._[2]
    if (!id || !/^[0-9a-f]{64}$/.test(id)) throw new Error('Public key must be 64 lowercase hex')
    await setLocalListItem(listName, id, action === 'add')
    console.log(`${action === 'add' ? 'Added' : 'Removed'} ${id} ${action === 'add' ? 'to' : 'from'} ${command}`)
    return
  }

  if (command === 'release') {
    const sub = args._[1]
    const protocol = args._[2]
    if (!sub || !protocol) throw new Error('Usage: release show|publish <protocol> ...')
    if (sub === 'show') {
      const authority =
        stringArg(args, 'authority') ||
        (await loadKeyFile(keyFile, vaultPassphrase(args))).publicKeyHex
      if (!/^[0-9a-f]{64}$/.test(authority)) throw new Error('Invalid authority public key')
      const state = await withSocial((social) => readReleaseRecord(social, protocol, authority))
      if (!state) {
        console.log('No release state exists for this protocol and authority.')
        return
      }
      if (args.json) {
        console.log(JSON.stringify(state, null, 2))
        return
      }
      console.log(`Protocol: ${state.protocol}`)
      console.log(`Authority: ${state.authority}`)
      console.log(`Current version: ${state.currentVersion}`)
      console.log(`WASM hash: ${state.wasmHash}`)
      console.log(`Revision: ${state.revision}`)
      const fromArg = stringArg(args, 'from')
      if (fromArg !== undefined) {
        const fromVersion = Number(fromArg)
        const target = resolveReleaseFrom(state, fromVersion)
        if (target) console.log(`Resolve from v${fromVersion}: v${target.version} ${target.wasmHash}`)
        else console.log(`No migration path from v${fromArg}`)
      }
      return
    }
    if (sub === 'publish') {
      const key = await loadKeyFile(keyFile, vaultPassphrase(args))
      const currentVersion = Number(stringArg(args, 'current-version'))
      if (!Number.isInteger(currentVersion) || currentVersion < 1)
        throw new Error('Missing or invalid --current-version')
      const wasmHash = stringArg(args, 'wasm-hash')
      if (!wasmHash || !/^[0-9a-f]{64}$/.test(wasmHash))
        throw new Error('Missing or invalid --wasm-hash (64 lowercase hex)')
      let migrations: any[] | undefined
      const migArg = stringArg(args, 'migrations')
      if (migArg !== undefined) {
        const text = migArg.startsWith('@') ? await readFile(migArg.slice(1), 'utf8') : migArg
        try {
          migrations = JSON.parse(text)
        } catch {
          throw new Error('--migrations must be valid JSON')
        }
        if (!Array.isArray(migrations)) throw new Error('Migrations must be a JSON array')
      }
      const out = await withSocial((social) =>
        publishReleaseRecord(social, key, protocol, { currentVersion, wasmHash, migrations }),
      )
      if (args.json) {
        console.log(JSON.stringify(out.state, null, 2))
        return
      }
      console.log(`Published release ${protocol} revision ${out.state.revision} (v${out.state.currentVersion})`)
      return
    }
    throw new Error('Usage: release show|publish <protocol> ...')
  }

  if (command === 'search') {
    const query = args._.slice(1).join(' ')
    if (!query) throw new Error('Missing search query')
    const limit = Number(stringArg(args, 'limit') || 36)
    if (!Number.isInteger(limit) || limit < 1) throw new Error('Invalid --limit')
    let sources = listArg(args, 'source')
    if (!sources.length) {
      const key = await loadKeyFile(keyFile, vaultPassphrase(args))
      sources = await knownPublishers(key.publicKeyHex)
    }
    const blocked = await loadLocalList('blocked')
    const muted = await loadLocalList('muted')
    const moderators = await loadLocalList('moderators')
    const items = await withSocial(async (social) => {
      const found = await searchFeed(social, sources, query, limit, { blocked, muted })
      return moderateFeed(social, found, moderators)
    })
    if (args.json) {
      console.log(JSON.stringify(items, null, 2))
      return
    }
    if (!items.length) {
      console.log('No matches.')
      return
    }
    for (const { entry, post } of items) {
      console.log(`${post.authorId}:${post.postId} ${post.title} [${((entry.tags || post.tags) || []).join(',')}]`)
    }
    return
  }

  if (command === 'keeper') {
    await runKeeperCommand(args, peerPort)
    return
  }

  usage()
  process.exit(1)
}

run().catch((e) => {
  console.error('Error: ' + (e?.message || String(e)))
  process.exit(1)
})
