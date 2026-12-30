// Identity vault persistence. The website container runs in an opaque iframe
// without reliable Web Storage, so the encrypted envelope lives in the
// node-side user-vault delegate (scoped per web app). Dev loopback mode falls
// back to localStorage with the same ciphertext format.
import { UserVaultDelegate, connectUserVaultDelegate, b64uDecode, b64uEncode } from '@freeimg/protocol'
import delegateWasm from '@freeimg/contract-artifacts/freeimg-user-vault.wasm'

export type VaultBackend = 'delegate' | 'local'
export type PendingRecord = Record<string, unknown>

const LOCAL_KEY = 'freeimg.vault.v1'
const LOCAL_DEVICE_KEY = 'freeimg.vault.device.v1'
const LOCAL_PENDING_KEY = 'freeimg.pending.comments.v1'
const DELEGATE_SLOT_MAX = 12_000
const enc = new TextEncoder()
const dec = new TextDecoder()

// The frozen delegate has a single slot per web app. Wrap the vault blob with
// the device auto-unlock secret and the signed pending comments queue so they
// survive reloads.
type StoredState = { vault: string | null; device: string | null; pending: PendingRecord[] }

function isRecord(value: unknown): value is PendingRecord {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function decodeState(raw: string | null): StoredState {
  if (!raw) return { vault: null, device: null, pending: [] }
  try {
    const parsed = JSON.parse(dec.decode(b64uDecode(raw)))
    if (
      isRecord(parsed) &&
      parsed.v === 2 &&
      'vault' in parsed &&
      Array.isArray(parsed.pending)
    ) {
      return {
        vault: typeof parsed.vault === 'string' ? parsed.vault : null,
        device: typeof parsed.device === 'string' ? parsed.device : null,
        pending: parsed.pending.filter(isRecord),
      }
    }
  } catch {}
  // Legacy slot: raw encrypted vault envelope.
  return { vault: raw, device: null, pending: [] }
}

function encodeState(state: StoredState): string | null {
  const pending = [...state.pending]
  let encoded = ''
  for (;;) {
    encoded = b64uEncode(
      enc.encode(
        JSON.stringify({ v: 2, vault: state.vault, device: state.device, pending }),
      ),
    )
    if (encoded.length <= DELEGATE_SLOT_MAX || pending.length <= 1) break
    pending.shift()
  }
  return encoded.length <= DELEGATE_SLOT_MAX ? encoded : null
}

// Serialize all slot mutations so concurrent vault/pending writes cannot clobber.
let queue: Promise<unknown> = Promise.resolve()
function serial<T>(fn: () => Promise<T>): Promise<T> {
  const next = queue.then(fn, fn)
  queue = next.catch(() => {})
  return next
}

function commandUrl() {
  return (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/v1/contract/command'
}

// The gateway can close a websocket after a delegate response, so each vault
// operation uses a fresh short-lived delegate connection and closes it after.
async function withDelegate<T>(fn: (delegate: UserVaultDelegate) => Promise<T>): Promise<T> {
  let delegate: UserVaultDelegate | null = null
  try {
    delegate = await connectUserVaultDelegate({ url: commandUrl(), wasm: delegateWasm, timeoutMs: 8000 })
    return await fn(delegate)
  } finally {
    try {
      ;(delegate?.client as any)?.ws?.close()
    } catch {}
  }
}

// Dev/localStorage fallback for pending comments when the delegate is
// unavailable or in dev loopback mode. An opaque iframe denies Web Storage.
let memoryPending: PendingRecord[] = []

function loadLocalPending(): PendingRecord[] {
  try {
    const raw = JSON.parse(localStorage.getItem(LOCAL_PENDING_KEY) || '[]')
    return Array.isArray(raw) ? raw.filter(isRecord) : memoryPending
  } catch {
    return memoryPending
  }
}

function saveLocalPending(list: PendingRecord[]): boolean {
  memoryPending = list
  try {
    localStorage.setItem(LOCAL_PENDING_KEY, JSON.stringify(list))
    return true
  } catch {
    return false
  }
}

function localGet(): string | null {
  try {
    return localStorage.getItem(LOCAL_KEY)
  } catch {
    return null
  }
}

function localDeviceGet(): string | null {
  try {
    return localStorage.getItem(LOCAL_DEVICE_KEY)
  } catch {
    return null
  }
}

export interface LoadedVault {
  blob: string | null
  deviceSecret: string | null
  backend: VaultBackend
}

export async function loadVault(): Promise<LoadedVault> {
  if (__FREEIMG_WEBSITE__) {
    try {
      const state = await serial(async () => decodeState(await withDelegate((delegate) => delegate.get())))
      return { blob: state.vault, deviceSecret: state.device, backend: 'delegate' }
    } catch (e) {
      // A node without the delegate or an unreachable delegate still lets a
      // local browser session work; surface nothing secret and use local storage.
      void e
    }
  }
  return { blob: localGet(), deviceSecret: localDeviceGet(), backend: 'local' }
}

export async function saveVault(
  blob: string,
  deviceSecret: string | null,
  preferred: VaultBackend,
): Promise<VaultBackend> {
  let delegateError: unknown = null
  if (preferred === 'delegate' || __FREEIMG_WEBSITE__) {
    try {
      await serial(async () => {
        const state = decodeState(await withDelegate((delegate) => delegate.get()))
        state.vault = blob
        state.device = deviceSecret
        const encoded = encodeState(state)
        if (!encoded) throw Error('Identity vault is too large for the delegate slot.')
        await withDelegate((delegate) => delegate.set(encoded))
      })
      return 'delegate'
    } catch (e) {
      delegateError = e
      if (preferred === 'delegate' && !__FREEIMG_WEBSITE__) throw e
      // fall through to local storage in a browser that permits it
    }
  }
  try {
    localStorage.setItem(LOCAL_KEY, blob)
    if (deviceSecret) localStorage.setItem(LOCAL_DEVICE_KEY, deviceSecret)
    else localStorage.removeItem(LOCAL_DEVICE_KEY)
    return 'local'
  } catch {
    const detail = delegateError instanceof Error ? ` (${delegateError.message})` : ''
    throw new Error('Could not persist the identity vault in this browser' + detail + '.')
  }
}

export async function clearVault(backend: VaultBackend): Promise<void> {
  if (backend === 'delegate' || __FREEIMG_WEBSITE__) {
    try {
      await serial(() => withDelegate((delegate) => delegate.clear()))
    } catch (e) {
      if (backend === 'delegate' && !__FREEIMG_WEBSITE__) throw e
    }
  }
  memoryPending = []
  try {
    localStorage.removeItem(LOCAL_KEY)
    localStorage.removeItem(LOCAL_DEVICE_KEY)
    localStorage.removeItem(LOCAL_PENDING_KEY)
  } catch {}
}

function sameRecord(a: PendingRecord, authorId: string, commentId: string) {
  return a.authorId === authorId && a.commentId === commentId
}

export async function loadPendingComments(): Promise<PendingRecord[]> {
  if (__FREEIMG_WEBSITE__) {
    try {
      return await serial(async () => decodeState(await withDelegate((delegate) => delegate.get())).pending)
    } catch {
      return loadLocalPending()
    }
  }
  return loadLocalPending()
}

export async function savePendingComment(record: PendingRecord): Promise<boolean> {
  const authorId = String(record.authorId ?? '')
  const commentId = String(record.commentId ?? '')
  const withRecord = (list: PendingRecord[]) => [
    ...list.filter((r) => !sameRecord(r, authorId, commentId)),
    record,
  ]
  if (__FREEIMG_WEBSITE__) {
    try {
      return await serial(async () => {
        const state = decodeState(await withDelegate((delegate) => delegate.get()))
        state.pending = withRecord(state.pending).slice(-32)
        const encoded = encodeState(state)
        if (!encoded) return false
        await withDelegate((delegate) => delegate.set(encoded))
        return true
      })
    } catch {
      return saveLocalPending(withRecord(loadLocalPending()))
    }
  }
  return saveLocalPending(withRecord(loadLocalPending()))
}

export async function removePendingComment(authorId: string, commentId: string): Promise<void> {
  memoryPending = memoryPending.filter((r) => !sameRecord(r, authorId, commentId))
  if (__FREEIMG_WEBSITE__) {
    try {
      await serial(async () => {
        const state = decodeState(await withDelegate((delegate) => delegate.get()))
        const pending = state.pending.filter((r) => !sameRecord(r, authorId, commentId))
        if (pending.length === state.pending.length) return
        state.pending = pending
        const encoded = encodeState(state)
        if (encoded) await withDelegate((delegate) => delegate.set(encoded))
      })
      return
    } catch {
      // fall through to local/memory cleanup
    }
  }
  saveLocalPending(loadLocalPending().filter((r) => !sameRecord(r, authorId, commentId)))
}
