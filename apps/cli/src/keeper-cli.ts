import { chmod, mkdir } from 'node:fs/promises'
import { homedir } from 'node:os'
import { resolve } from 'node:path'
import { Keeper } from '@freeimg/media/keeper'
import { FileStore } from '@freeimg/media/store-file'
import { stringArg, type ParsedArgs } from './args.ts'
import { makeMedia } from './media.ts'
import { loadReferenceInput } from './reference.ts'
import { parseTagsInput } from './social-ops.ts'

function defaultStateDir() {
  return process.env.FREEIMG_KEEPER_DIR || resolve(homedir(), '.local', 'share', 'freeimg', 'keeper')
}

function numberOpt(args: ParsedArgs, name: string): number | undefined {
  const raw = stringArg(args, name)
  if (raw === undefined) return undefined
  const n = Number(raw)
  if (!Number.isFinite(n)) throw new Error(`Invalid --${name}`)
  return n
}

function printReport(kind: string, report: any, json: boolean, out: (line: string) => void) {
  if (json) {
    out(JSON.stringify(report, null, 2))
    return
  }
  for (const item of report.items ?? []) {
    const missing = item.shardHealth ? ` missing=${item.shardHealth.missingShards}/${item.shardHealth.totalShards}` : ''
    const repaired = Array.isArray(item.repaired) ? ` repaired=${item.repaired.length}` : ''
    const unrecoverable = Array.isArray(item.unrecoverable) && item.unrecoverable.length ? ` unrecoverable=${item.unrecoverable.length}` : ''
    const label = item.label || item.mediaId
    out(`${item.status} ${label} ${item.mediaId}${missing}${repaired}${unrecoverable}`)
  }
  out(`${kind}: ${report.total} item(s) ${JSON.stringify(report.summary)}`)
}

export async function runKeeperCommand(args: ParsedArgs, peerPort: number, out = console.log) {
  const sub = args._[1]
  if (!sub || args.help) {
    out(`freeimg keeper <command>
  keeper track <share-url|token|reference.json> [--label label] [--tags a,b] [--state dir]
  keeper list [--state dir]
  keeper check [--limit n] [--state dir]
  keeper repair [--limit n] [--all] [--state dir]
  keeper backup <destDir> [--state dir]
  keeper daemon [--interval 3600] [--state dir]`)
    return
  }
  const stateDir = resolve(stringArg(args, 'state') || defaultStateDir())
  await mkdir(stateDir, { recursive: true, mode: 0o700 })
  try {
    await chmod(stateDir, 0o700)
  } catch {}
  const store = new FileStore(stateDir)
  const { fm, close } = await makeMedia(peerPort, { store })
  const keeper = new Keeper({ fm, store })
  const json = !!args.json
  try {
    if (sub === 'track') {
      const input = args._[2]
      if (!input) throw new Error('Missing share-url, token or reference.json')
      const reference = await loadReferenceInput(input)
      const summary = await keeper.track(reference, {
        label: stringArg(args, 'label'),
        tags: parseTagsInput(stringArg(args, 'tags')),
      })
      if (json) out(JSON.stringify(summary, null, 2))
      else out(`Tracked ${summary.mediaId} ${summary.label || ''} (${summary.objectCount} objects)`)
    } else if (sub === 'list') {
      const items = keeper.list()
      if (json) out(JSON.stringify(items, null, 2))
      else if (!items.length) out('No tracked media.')
      else for (const m of items) out(`${m.mediaId} ${m.lastStatus || 'UNCHECKED'} ${m.label || ''}`)
    } else if (sub === 'check') {
      const report = await keeper.check({ limit: numberOpt(args, 'limit') })
      printReport('Check', report, json, out)
    } else if (sub === 'repair') {
      const report = await keeper.repair({ limit: numberOpt(args, 'limit'), all: !!args.all })
      printReport('Repair', report, json, out)
    } else if (sub === 'backup') {
      const dest = args._[2]
      if (!dest) throw new Error('Missing backup destination directory')
      const result = await keeper.backup(dest)
      if (json) out(JSON.stringify(result, null, 2))
      else out(`Backup written to ${result.dir} (${result.tracked} tracked, ${result.files} files, ${result.bytes} bytes)`)
    } else if (sub === 'daemon') {
      const intervalSec = numberOpt(args, 'interval') ?? 3600
      if (!(intervalSec > 0)) throw new Error('--interval must be positive seconds')
      let stopping = false
      let wake: (() => void) | null = null
      let timer: ReturnType<typeof setTimeout> | null = null
      const stop = () => {
        stopping = true
        if (timer) clearTimeout(timer)
        wake?.()
      }
      process.once('SIGINT', stop)
      process.once('SIGTERM', stop)
      try {
        while (!stopping) {
          const report = await keeper.runOnce({ check: true, repair: true })
          out(
            JSON.stringify({
              at: new Date().toISOString(),
              check: report.check?.summary,
              repair: report.repair?.summary,
            }),
          )
          if (stopping) break
          await new Promise<void>((resolveSleep) => {
            wake = resolveSleep
            timer = setTimeout(resolveSleep, intervalSec * 1000)
          })
          wake = null
          timer = null
        }
      } finally {
        process.removeListener('SIGINT', stop)
        process.removeListener('SIGTERM', stop)
      }
    } else {
      throw new Error(`Unknown keeper command: ${sub}`)
    }
  } finally {
    close()
  }
}
