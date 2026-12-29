#!/usr/bin/env node
// Fimgur CLI: FreeMedia upload/download, social protocol commands and FreeMedia Keeper.
import { access, readFile, writeFile } from 'node:fs/promises'
import { basename, resolve } from 'node:path'
import {
  DEFAULT_BASE_URL,
  FIMGUR_CONTEXT,
  shareUrl,
  stableUrl,
  uploadPublicImage,
} from '@fimgur/core'
import { keyPairFromSeed } from '@fimgur/protocol'
import { parseArgs, listArg, stringArg } from './args.ts'
import { loadCollectionIds, rememberCollection } from './config.ts'
import {
  defaultKeyFile,
  generateIdentityKey,
  loadKeyFile,
  parseSeedInput,
  saveKeyFile,
} from './keyfile.ts'
import { runKeeperCommand } from './keeper-cli.ts'
import { filePrekeyStoreFor } from './prekeys.ts'
import { makeMedia, makeSocial } from './media.ts'
import { loadReferenceInput } from './reference.ts'
import {
  addCommentAuto,
  castVoteValue,
  claimHandleOp,
  createCollection,
  createImagePost,
  deletePost,
  editCommentByRef,
  editPost,
  filterTarget,
  getPost,
  labelTarget,
  listCollections,
  listComments,
  parsePostRef,
  parseTagsInput,
  publishIdentityWithUsername,
  readModerationSummary,
  readOwnMessages,
  readOwnNotifications,
  readTallyForPost,
  reportTarget,
  resolveHandleQuery,
  resolveRecipient,
  searchDiscovery,
  sendNotificationBestEffort,
  sendPrivateMessageBestEffort,
  setEdge,
  toggleBookmark,
  uploadImageForSocial,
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

function usage() {
  console.log(`Fimgur CLI
  fimgur upload <image> [--peer-port 7509] [--base ${DEFAULT_BASE_URL}] [--name name]
  fimgur download <share-url|token|reference.json> [--out file] [--peer-port 7509]
  fimgur identity new [--username u] [--key-file path]
  fimgur identity show [--key-file path]
  fimgur identity import <seed> [--username u] [--key-file path]
  fimgur post <image> [--title t] [--description d] [--tags a,b] [--visibility public|unlisted] [--content-warning w] [--key-file path]
  fimgur post show <postRef|authorId postId>
  fimgur post edit <postRef> [--title t] [--description d] [--tags a,b] [--visibility public|unlisted] [--content-warning w]
  fimgur post delete <postRef>
  fimgur comments <postRef>
  fimgur comment <postRef> <text> [--parent authorId:commentId] [--image path]
  fimgur comment edit <postRef> <authorId:commentId> <text>
  fimgur comment delete <postRef> <authorId:commentId>
  fimgur vote <postRef> up|down|clear
  fimgur tally <postRef>
  fimgur follow <pubkey> | unfollow <pubkey> | mute <pubkey> | unmute <pubkey> | block <pubkey> | unblock <pubkey>
  fimgur tags follow <tag> | tags unfollow <tag>
  fimgur handle claim <handle> | handle resolve <handle[~suffix]>
  fimgur collection create <name> [--visibility public|unlisted|private] [--id id] [--description d]
  fimgur collection list [--ids a,b]
  fimgur bookmark <postRef>
  fimgur message send <recipient pubkey|@handle> <text>
  fimgur inbox
  fimgur notify send <recipient pubkey|@handle> <type> <target> | notifications
  fimgur moderation report <providerId> <targetId> <reason> [--label l]
  fimgur moderation label <providerId> <targetId> <label>
  fimgur moderation filter <providerId> <targetId> hide|warn|blur [--label l] [--reason r]
  fimgur moderation show <providerId>
  fimgur search <query> [--source publisherPubKey]...
  fimgur keeper <track|list|check|repair|backup|daemon> ... (see "fimgur keeper --help")

Common options: --peer-port (default FREENET_PORT/7509), --key-file (default FIMGUR_KEY_FILE or ~/.config/fimgur/identity.json)`)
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
      const out = await fm.download(reference, FIMGUR_CONTEXT)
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
      await saveKeyFile(keyFile, key.secretKey)
      const username = stringArg(args, 'username')
      if (username !== undefined) {
        await withSocial((social) => publishIdentityWithUsername(social, key, username))
      }
      console.log(`Public key: ${key.publicKeyHex}`)
      if (username !== undefined) console.log(`Identity: @${username}`)
      console.log(`Key file: ${resolve(keyFile)}`)
      return
    }
    if (sub === 'show') {
      const key = await loadKeyFile(keyFile)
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
        console.log(`Revision: ${state.revision}`)
      })
      return
    }
    if (sub === 'import') {
      const seedInput = args._[2]
      if (!seedInput) throw new Error('Missing recovery seed (64 hex or 43 base64url characters)')
      const seed = parseSeedInput(seedInput)
      const key = keyPairFromSeed(seed)
      await saveKeyFile(keyFile, seed)
      const username = stringArg(args, 'username')
      if (username !== undefined) {
        await withSocial((social) => publishIdentityWithUsername(social, key, username))
      }
      console.log(`Public key: ${key.publicKeyHex}`)
      console.log(`Key file: ${resolve(keyFile)}`)
      return
    }
    throw new Error('Usage: identity new|show|import ...')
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
      const key = await loadKeyFile(keyFile)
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
      const key = await loadKeyFile(keyFile)
      await withSocial((social) => deletePost(social, key, ref))
      console.log(`Deleted post ${ref}`)
      return
    }
    const input = args._[1]
    if (!input) throw new Error('Missing image path')
    const key = await loadKeyFile(keyFile)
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

  if (command === 'comments') {
    const ref = args._[1]
    if (!ref) throw new Error('Missing postRef')
    const { authorId, postId } = parsePostRef(ref)
    void authorId
    const comments = await withSocial((social) => listComments(social, postId))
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
      const key = await loadKeyFile(keyFile)
      await withSocial((social) => editCommentByRef(social, key, ref, commentRef, { content: text }))
      console.log(`Edited comment ${commentRef}`)
      return
    }
    if (sub === 'delete') {
      const ref = args._[2]
      const commentRef = args._[3]
      if (!ref || !commentRef) throw new Error('Usage: comment delete <postRef> <authorId:commentId>')
      const key = await loadKeyFile(keyFile)
      await withSocial((social) => editCommentByRef(social, key, ref, commentRef, { deleted: true }))
      console.log(`Deleted comment ${commentRef}`)
      return
    }
    const ref = args._[1]
    const text = args._[2]
    if (!ref || text === undefined) throw new Error('Usage: comment <postRef> <text> [--parent ...] [--image path]')
    const key = await loadKeyFile(keyFile)
    const { authorId, postId } = parsePostRef(ref)
    void authorId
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
    const record = await withSocial((social) =>
      addCommentAuto(social, key, postId, { content: text, ...(parentId ? { parentId } : {}), ...(attachment ? { attachment } : {}) }),
    )
    console.log(`Comment: ${record.authorId}:${record.commentId}`)
    return
  }

  if (command === 'vote') {
    const ref = args._[1]
    const dir = args._[2]
    if (!ref || !dir) throw new Error('Usage: vote <postRef> up|down|clear')
    const value = dir === 'up' ? 1 : dir === 'down' ? -1 : dir === 'clear' ? 0 : null
    if (value === null) throw new Error('Vote must be up, down or clear')
    const key = await loadKeyFile(keyFile)
    const result = await withSocial((social) => castVoteValue(social, key, ref, value as -1 | 0 | 1))
    console.log(`Vote: ${dir} on ${ref} (revision ${(result as any).revision})`)
    return
  }

  if (command === 'tally') {
    const ref = args._[1]
    if (!ref) throw new Error('Missing postRef')
    const tally = await withSocial((social) => readTallyForPost(social, ref))
    console.log(JSON.stringify(tally))
    return
  }

  if (['follow', 'unfollow', 'mute', 'unmute', 'block', 'unblock'].includes(command)) {
    const targetArg = args._[1]
    if (!targetArg) throw new Error(`Missing target for ${command}`)
    const relation = command.startsWith('un') ? command.slice(2) : command
    const active = !command.startsWith('un')
    const key = await loadKeyFile(keyFile)
    await withSocial(async (social) => {
      const target = /^[0-9a-f]{64}$/.test(targetArg) ? targetArg : await resolveRecipient(social, targetArg)
      await setEdge(social, key, relation as 'follow' | 'mute' | 'block', 'user', target, active)
      console.log(`${relation} ${target} ${active ? 'on' : 'off'}`)
    })
    return
  }

  if (command === 'tags') {
    const sub = args._[1]
    const tag = args._[2]
    if (!tag || !['follow', 'unfollow'].includes(sub)) throw new Error('Usage: tags follow|unfollow <tag>')
    const key = await loadKeyFile(keyFile)
    await withSocial(async (social) => {
      await setEdge(social, key, 'follow', 'tag', tag, sub === 'follow')
    })
    console.log(`tag ${tag} follow ${sub === 'follow' ? 'on' : 'off'}`)
    return
  }

  if (command === 'handle') {
    const sub = args._[1]
    const value = args._[2]
    if (!value) throw new Error('Usage: handle claim <handle> | handle resolve <handle[~suffix]>')
    if (sub === 'claim') {
      const key = await loadKeyFile(keyFile)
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
      const key = await loadKeyFile(keyFile)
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
      await rememberCollection(key.publicKeyHex, { id: out.id, name, visibility })
      console.log(`Collection: ${out.ref} (${visibility})`)
      return
    }
    if (sub === 'list') {
      const key = await loadKeyFile(keyFile)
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
    const key = await loadKeyFile(keyFile)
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
    const key = await loadKeyFile(keyFile)
    const prekeyStore = filePrekeyStoreFor(keyFile, key.publicKeyHex)
    await withSocial(async (social) => {
      const recipientId = await resolveRecipient(social, recipientArg)
      const record = await sendPrivateMessageBestEffort(social, key, recipientId, text, { prekeyStore })
      console.log(`Sent message ${record.messageId} to ${recipientId}`)
    })
    return
  }

  if (command === 'inbox') {
    const key = await loadKeyFile(keyFile)
    const prekeyStore = filePrekeyStoreFor(keyFile, key.publicKeyHex)
    const messages = await withSocial((social) =>
      readOwnMessages(social, key, key.publicKeyHex, 6, { prekeyStore }),
    )
    if (!messages.length) {
      console.log('No messages.')
      return
    }
    for (const item of messages) {
      console.log(`${item.record.createdAt} ${item.record.senderId}: ${item.plaintext}`)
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
    const key = await loadKeyFile(keyFile)
    await withSocial(async (social) => {
      const recipientId = await resolveRecipient(social, recipientArg)
      const ok = await sendNotificationBestEffort(social, key, recipientId, type as any, targetId)
      if (!ok) throw new Error('Failed to send notification')
      console.log(`Notification sent to ${recipientId}`)
    })
    return
  }

  if (command === 'notifications') {
    const key = await loadKeyFile(keyFile)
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
      const key = await loadKeyFile(keyFile)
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
      const key = await loadKeyFile(keyFile)
      const result: any = await withSocial((social) => labelTarget(social, key, providerId, targetId, label))
      console.log(`Labeled ${targetId} as ${label} (${result.record.recordId})`)
      return
    }
    if (sub === 'filter') {
      const providerId = args._[2]
      const targetId = args._[3]
      const action = args._[4]
      if (!providerId || !targetId || !action)
        throw new Error('Usage: moderation filter <providerId> <targetId> hide|warn|blur')
      const key = await loadKeyFile(keyFile)
      const result: any = await withSocial((social) =>
        filterTarget(social, key, providerId, targetId, action as any, {
          label: stringArg(args, 'label'),
          reason: stringArg(args, 'reason'),
        }),
      )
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

  if (command === 'search') {
    const query = args._.slice(1).join(' ')
    if (!query) throw new Error('Missing search query')
    let sources = listArg(args, 'source')
    if (!sources.length) {
      const key = await loadKeyFile(keyFile)
      sources = [key.publicKeyHex]
    }
    const entries = await withSocial((social) => searchDiscovery(social, query, sources))
    if (!entries.length) {
      console.log('No matches.')
      return
    }
    for (const e of entries)
      console.log(`${e.authorId}:${e.postId} ${e.title} [${(e.tags || []).join(',')}]`)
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
