// Identity vault persistence. The website container runs in an opaque iframe
// without reliable Web Storage, so the encrypted envelope lives in the
// node-side user-vault delegate (scoped per web app). Dev loopback mode falls
// back to localStorage with the same ciphertext format.
import { UserVaultDelegate, connectUserVaultDelegate } from '@fimgur/protocol'
import delegateWasm from '@fimgur/contract-artifacts/fimgur-user-vault.wasm'

export type VaultBackend = 'delegate' | 'local'

const LOCAL_KEY = 'fimgur.vault.v1'

let delegatePromise: Promise<UserVaultDelegate> | null = null

function vaultDelegate(): Promise<UserVaultDelegate> {
  if (!delegatePromise) {
    const url = (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/v1/contract/command'
    delegatePromise = connectUserVaultDelegate({ url, wasm: delegateWasm, timeoutMs: 8000 })
    delegatePromise.catch(() => {
      delegatePromise = null
    })
  }
  return delegatePromise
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
      const blob = await (await vaultDelegate()).get()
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
  if (preferred === 'delegate' || __FIMGUR_WEBSITE__) {
    try {
      await (await vaultDelegate()).set(blob)
      return 'delegate'
    } catch (e) {
      if (preferred === 'delegate' && !__FIMGUR_WEBSITE__) throw e
      // fall through to local storage in a browser that permits it
    }
  }
  try {
    localStorage.setItem(LOCAL_KEY, blob)
    return 'local'
  } catch {
    throw new Error('Could not persist the identity vault in this browser.')
  }
}

export async function clearVault(backend: VaultBackend): Promise<void> {
  if (backend === 'delegate' || __FIMGUR_WEBSITE__) {
    try {
      await (await vaultDelegate()).clear()
    } catch (e) {
      if (backend === 'delegate' && !__FIMGUR_WEBSITE__) throw e
    }
  }
  try {
    localStorage.removeItem(LOCAL_KEY)
  } catch {}
}
