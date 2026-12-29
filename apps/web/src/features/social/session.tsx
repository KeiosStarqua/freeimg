import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  b64uDecode,
  b64uEncode,
  keyPairFromSeed,
  randomBytes,
  type KeyPair,
} from '@fimgur/protocol'
import type { IdentityState } from './types.ts'
import { socialClient, friendlySocialError } from './transport.ts'
import { clearIdentityCache } from './components.tsx'
import { decryptVault, encryptVault, parseSeedInput, type VaultDeviceKey, type VaultPayload } from './vault-crypto.ts'
import { clearVault, loadVault, saveVault, type VaultBackend } from './vault.ts'

const HANDLE_KEY = 'fimgur.handles.v1'

function loadHandles(): Record<string, string> {
  try {
    const raw = JSON.parse(localStorage.getItem(HANDLE_KEY) || '{}')
    return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}
  } catch {
    return {}
  }
}

function saveHandle(identityId: string, handle: string) {
  const all = loadHandles()
  all[identityId] = handle
  try {
    localStorage.setItem(HANDLE_KEY, JSON.stringify(all))
  } catch {}
}

export type ProfileInput = {
  username: string
  displayName?: string
  bio?: string
  links?: string[]
}

export type SessionStatus = 'loading' | 'no-vault' | 'locked' | 'unlocked'

export interface SessionValue {
  status: SessionStatus
  backend: VaultBackend
  key: KeyPair | null
  identity: IdentityState | null
  handle: string
  devices: VaultDeviceKey[]
  error: string
  unlock(passphrase: string): Promise<void>
  create(passphrase: string, profile: ProfileInput, handle?: string): Promise<void>
  importSeed(passphrase: string, recovery: string): Promise<void>
  lock(): void
  resetVault(): Promise<void>
  refreshIdentity(): Promise<void>
  publishProfile(input: ProfileInput): Promise<IdentityState>
  claimHandle(handle: string): Promise<void>
  addDevice(passphrase: string): Promise<string>
  revokeDevice(passphrase: string, devicePublicKey: string): Promise<void>
  exportRecovery(): string
  refreshHandle(): void
}

const SessionContext = createContext<SessionValue | null>(null)

export function SessionProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<SessionStatus>('loading')
  const [backend, setBackend] = useState<VaultBackend>('local')
  const [key, setKey] = useState<KeyPair | null>(null)
  const [identity, setIdentity] = useState<IdentityState | null>(null)
  const [devices, setDevices] = useState<VaultDeviceKey[]>([])
  const [handle, setHandle] = useState('')
  const [error, setError] = useState('')
  const blobRef = useRef<string | null>(null)
  const payloadRef = useRef<VaultPayload | null>(null)

  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        const loaded = await loadVault()
        if (!alive) return
        blobRef.current = loaded.blob
        setBackend(loaded.backend)
        setStatus(loaded.blob ? 'locked' : 'no-vault')
      } catch (e) {
        if (!alive) return
        setError(friendlySocialError(e))
        setStatus('no-vault')
      }
    })()
    return () => {
      alive = false
    }
  }, [])

  const refreshHandle = useCallback(() => {
    setHandle(key ? (loadHandles()[key.publicKeyHex] ?? '') : '')
  }, [key])

  const refreshIdentity = useCallback(async () => {
    if (!key) return
    const social = socialClient()
    try {
      const state = await social.readIdentity(key.publicKeyHex)
      setIdentity(state ? (state as unknown as IdentityState) : null)
      setError('')
    } catch (e) {
      setError(friendlySocialError(e))
    }
  }, [key])

  const finishUnlock = useCallback(
    async (payload: VaultPayload, nextKey: KeyPair) => {
      payloadRef.current = payload
      setKey(nextKey)
      setDevices(payload.devices ?? [])
      setHandle(loadHandles()[nextKey.publicKeyHex] ?? '')
      setStatus('unlocked')
      const social = socialClient()
      try {
        const state = await social.readIdentity(nextKey.publicKeyHex)
        setIdentity(state ? (state as unknown as IdentityState) : null)
      } catch (e) {
        setIdentity(null)
        setError(friendlySocialError(e))
      }
    },
    [],
  )

  const unlock = useCallback(
    async (passphrase: string) => {
      if (!blobRef.current) throw Error('No identity vault exists on this node yet.')
      const payload = await decryptVault(blobRef.current, passphrase)
      await finishUnlock(payload, keyPairFromSeed(b64uDecode(payload.seed)))
    },
    [finishUnlock],
  )

  const create = useCallback(
    async (passphrase: string, profile: ProfileInput, handleName?: string) => {
      const seedBytes = randomBytes(32)
      const nextKey = keyPairFromSeed(seedBytes)
      const payload: VaultPayload = {
        v: 1,
        seed: b64uEncode(seedBytes),
        devices: [],
        createdAt: Date.now(),
      }
      const blob = await encryptVault(payload, passphrase)
      const savedBackend = await saveVault(blob, __FIMGUR_WEBSITE__ ? 'delegate' : 'local')
      blobRef.current = blob
      setBackend(savedBackend)
      await finishUnlock(payload, nextKey)
      const state = await socialClient().publishIdentity(nextKey, {
        username: profile.username.trim().toLowerCase(),
        displayName: profile.displayName ?? '',
        bio: profile.bio ?? '',
        links: profile.links ?? [],
      })
      setIdentity(state.state as unknown as IdentityState)
      if (handleName) {
        await socialClient().claimHandle(handleName, nextKey)
        saveHandle(nextKey.publicKeyHex, handleName)
        setHandle(handleName)
      }
    },
    [finishUnlock],
  )

  const importSeed = useCallback(
    async (passphrase: string, recovery: string) => {
      const seedBytes = parseSeedInput(recovery)
      const nextKey = keyPairFromSeed(seedBytes)
      const payload: VaultPayload = {
        v: 1,
        seed: b64uEncode(seedBytes),
        devices: [],
        createdAt: Date.now(),
      }
      const blob = await encryptVault(payload, passphrase)
      const savedBackend = await saveVault(blob, __FIMGUR_WEBSITE__ ? 'delegate' : 'local')
      blobRef.current = blob
      setBackend(savedBackend)
      await finishUnlock(payload, nextKey)
    },
    [finishUnlock],
  )

  const lock = useCallback(() => {
    if (!blobRef.current) return
    payloadRef.current = null
    setKey(null)
    setIdentity(null)
    setDevices([])
    setHandle('')
    setStatus('locked')
  }, [])

  const resetVault = useCallback(async () => {
    await clearVault(backend)
    blobRef.current = null
    payloadRef.current = null
    setKey(null)
    setIdentity(null)
    setDevices([])
    setHandle('')
    setError('')
    setStatus('no-vault')
  }, [backend])

  const publishProfile = useCallback(
    async (input: ProfileInput) => {
      if (!key) throw Error('Unlock or create an identity first.')
      const social = socialClient()
      const clean: ProfileInput = {
        username: input.username.trim().toLowerCase(),
        displayName: (input.displayName ?? '').trim(),
        bio: (input.bio ?? '').trim(),
        links: input.links ?? [],
      }
      const result = identity
        ? await social.updateIdentity(key, clean)
        : await social.publishIdentity(key, clean)
      const next = result.state as unknown as IdentityState
      clearIdentityCache(key.publicKeyHex)
      setIdentity(next)
      return next
    },
    [key, identity],
  )

  const claimHandle = useCallback(
    async (handleName: string) => {
      if (!key) throw Error('Unlock or create an identity first.')
      const name = handleName.trim().toLowerCase()
      await socialClient().claimHandle(name, key)
      saveHandle(key.publicKeyHex, name)
      setHandle(name)
    },
    [key],
  )

  const savePayload = useCallback(
    async (passphrase: string, payload: VaultPayload) => {
      const blob = await encryptVault(payload, passphrase)
      const savedBackend = await saveVault(blob, backend)
      blobRef.current = blob
      payloadRef.current = payload
      setBackend(savedBackend)
    },
    [backend],
  )

  const addDevice = useCallback(
    async (passphrase: string) => {
      if (!key || !blobRef.current) throw Error('Unlock your identity first.')
      const payload = await decryptVault(blobRef.current, passphrase)
      const deviceSeed = randomBytes(32)
      const deviceKey = keyPairFromSeed(deviceSeed)
      const device: VaultDeviceKey = { seed: b64uEncode(deviceSeed), pub: deviceKey.publicKeyHex }
      const next: VaultPayload = { ...payload, devices: [...(payload.devices ?? []), device] }
      const result = await socialClient().grantDevice(key, key.publicKeyHex, device.pub)
      await savePayload(passphrase, next)
      setDevices(next.devices ?? [])
      clearIdentityCache(key.publicKeyHex)
      if (result.state) setIdentity(result.state as unknown as IdentityState)
      return device.pub
    },
    [key, savePayload],
  )

  const revokeDevice = useCallback(
    async (passphrase: string, devicePublicKey: string) => {
      if (!key || !blobRef.current) throw Error('Unlock your identity first.')
      const payload = await decryptVault(blobRef.current, passphrase)
      const next: VaultPayload = {
        ...payload,
        devices: (payload.devices ?? []).filter((d) => d.pub !== devicePublicKey),
      }
      const result = await socialClient().revokeDevice(key, key.publicKeyHex, devicePublicKey)
      await savePayload(passphrase, next)
      setDevices(next.devices ?? [])
      clearIdentityCache(key.publicKeyHex)
      if (result.state) setIdentity(result.state as unknown as IdentityState)
    },
    [key, savePayload],
  )

  const exportRecovery = useCallback(() => {
    if (!key) throw Error('Unlock your identity first.')
    return b64uEncode(key.secretKey)
  }, [key])

  const value = useMemo<SessionValue>(
    () => ({
      status,
      backend,
      key,
      identity,
      handle,
      devices,
      error,
      unlock,
      create,
      importSeed,
      lock,
      resetVault,
      refreshIdentity,
      publishProfile,
      claimHandle,
      addDevice,
      revokeDevice,
      exportRecovery,
      refreshHandle,
    }),
    [
      status,
      backend,
      key,
      identity,
      handle,
      devices,
      error,
      unlock,
      create,
      importSeed,
      lock,
      resetVault,
      refreshIdentity,
      publishProfile,
      claimHandle,
      addDevice,
      revokeDevice,
      exportRecovery,
      refreshHandle,
    ],
  )

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

export function useSession(): SessionValue {
  const value = useContext(SessionContext)
  if (!value) throw Error('useSession must be used inside SessionProvider')
  return value
}
