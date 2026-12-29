// Spawns an isolated local Freenet peer for tests and local development.
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'

export function freenetBinary() {
  const root = fileURLToPath(new URL('../..', import.meta.url))
  const candidates = [
    process.env.FREENET,
    join(root, '.bin', 'freenet'),
    join(root, '..', 'freecord', '.bin', 'freenet'),
    'freenet',
  ].filter(Boolean)
  for (const c of candidates) {
    if (c === 'freenet' || existsSync(c)) return c
  }
  throw Error('freenet binary not found; run bash tools/scripts/setup-linux.sh or set FREENET')
}

export async function peer(home: string, port: number) {
  const args = [
    'local',
    '--ws-api-address',
    '127.0.0.1',
    '--ws-api-port',
    String(port),
    '--disable-auto-update',
  ]
  for (const folder of ['config', 'data', 'log']) {
    const path = join(home, folder)
    mkdirSync(path, { recursive: true, mode: 0o700 })
    args.push('--' + folder + '-dir', path)
  }
  const node = spawn(freenetBinary(), args, { stdio: ['ignore', 'ignore', 'inherit'] })
  let failure: Error | undefined
  node.on('error', (e) => (failure = e))
  try {
    for (let i = 0; i < 100; i++) {
      await sleep(100)
      if (failure) throw failure
      if (node.exitCode !== null) throw Error('Freenet exited. Is the lab port occupied?')
      if (await reachable(port)) return node
    }
    throw Error('Freenet did not start')
  } catch (e) {
    node.kill()
    throw e
  }
}

function reachable(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const ws = new WebSocket(`ws://127.0.0.1:${port}/v1/contract/command`)
    const done = (ok: boolean) => {
      try {
        ws.close()
      } catch {}
      resolve(ok)
    }
    ws.addEventListener('open', () => done(true), { once: true })
    ws.addEventListener('error', () => done(false), { once: true })
    setTimeout(() => done(false), 500)
  })
}
