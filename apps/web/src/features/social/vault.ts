// Identity vault persistence. The website container runs in an opaque iframe
// without reliable Web Storage, so the encrypted envelope lives in the
// node-side user-vault delegate (scoped per web app). Dev loopback mode falls
// back to localStorage with the same ciphertext format.
import { UserVaultDelegate, connectUserVaultDelegate } from '@fimgur/protocol'
import delegateWasm from '@fimgur/contract-artifacts/fimgur-user-vault.wasm'

export type VaultBackend = 'delegate' | 'local'

const LOCAL_KEY = 'fimgur.vault.v1'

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

function localGet(): string | null {
  try {
    return localStorage.getItem(LOCAL_KEY)
  } catch {
    return null
  }
}

export async function loadVault(): Promise<{ blob: string | null; backend: VaultBackend }> {
  if (__FIMGUR_WEBSITE__) {
    try {
      const blob = await withDelegate((delegate) => delegate.get())
      return { blob, backend: 'delegate' }
    } catch (e) {
      // A node without the delegate or an unreachable delegate still lets a
      // local browser session work; surface nothing secret and use local storage.
      void e
    }
  }
  return { blob: localGet(), backend: 'local' }
}

export async function saveVault(blob: string, preferred: VaultBackend): Promise<VaultBackend> {
  let delegateError: unknown = null
  if (preferred === 'delegate' || __FIMGUR_WEBSITE__) {
    try {
      await withDelegate((delegate) => delegate.set(blob))
      return 'delegate'
    } catch (e) {
      delegateError = e
      if (preferred === 'delegate' && !__FIMGUR_WEBSITE__) throw e
      // fall through to local storage in a browser that permits it
    }
  }
  try {
    localStorage.setItem(LOCAL_KEY, blob)
    return 'local'
  } catch {
    const detail = delegateError instanceof Error ? ` (${delegateError.message})` : ''
    throw new Error('Could not persist the identity vault in this browser' + detail + '.')
  }
}

export async function clearVault(backend: VaultBackend): Promise<void> {
  if (backend === 'delegate' || __FIMGUR_WEBSITE__) {
    try {
      await withDelegate((delegate) => delegate.clear())
    } catch (e) {
      if (backend === 'delegate' && !__FIMGUR_WEBSITE__) throw e
    }
  }
  try {
    localStorage.removeItem(LOCAL_KEY)
  } catch {}
}
