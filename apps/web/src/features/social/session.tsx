import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  b64uDecode,
  b64uEncode,
  bytesToHex,
  keyPairFromSeed,
  randomBytes,
  type KeyPair,
} from '@freeimg/protocol'
import type { IdentityState, Obj } from './types.ts'
import { friendlySocialError, readIdentityFresh, withFreshSocial, writeSocialClient } from './transport.ts'
import { clearIdentityCache } from './components.tsx'
import { prekeyStoreFor } from './prekeys.ts'
import { validateReferenceBudget } from './avatar.ts'
import { decryptVault, encryptVaultV2, parseSeedInput, type VaultDeviceKey, type VaultPayload } from './vault-crypto.ts'
import { clearVault, loadVault, saveVault, type VaultBackend } from './vault.ts'

const HANDLE_KEY = 'freeimg.handles.v1'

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
  /** undefined keeps the current avatar, an object sets it, null removes it. */
  avatar?: Obj | null
  /** undefined keeps the current banner, an object sets it, null removes it. */
  banner?: Obj | null
}

function cleanIdentityMedia(value: Obj | null | undefined, label: string): Obj | null | undefined {
  if (value === undefined) return undefined
  if (value === null) return null
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw Error(`${label} must be a FreeMedia reference object or null.`)
  validateReferenceBudget(value)
  return value
}

export type CreateResult = {
  recovery: string
  username: string
  published: boolean
  error?: string
}

export type SessionStatus = 'loading' | 'no-vault' | 'locked' | 'unlocked'

export interface SessionValue {
  status: SessionStatus
  backend: VaultBackend
  key: KeyPair | null
  /** True while key is an in-memory guest identity that is not saved in a vault. */
  ephemeral: boolean
  identity: IdentityState | null
  identityLoading: boolean
  handle: string
  devices: VaultDeviceKey[]
  error: string
  unlock(passphrase: string): Promise<void>
  create(): Promise<CreateResult>
  importSeed(recovery: string): Promise<void>
  lock(): Promise<void>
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

function newDeviceSecret() {
  return b64uEncode(randomBytes(32))
}

function canonicalSeed(seed: string) {
  return b64uEncode(b64uDecode(seed))
}

// New vaults are encrypted with the canonical recovery key itself, so there is
// no passphrase to invent. Older passphrase vaults still unlock unchanged.
async function decryptAnyVault(blob: string, secret: string): Promise<{ payload: VaultPayload; pass: string }> {
  try {
    return { payload: await decryptVault(blob, secret), pass: secret }
  } catch (e) {
    let seed: Uint8Array
    try {
      seed = parseSeedInput(secret)
    } catch {
      throw e
    }
    const canonical = b64uEncode(seed)
    if (canonical === secret) throw e
    try {
      return { payload: await decryptVault(blob, canonical), pass: canonical }
    } catch {
      throw e
    }
  }
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<SessionStatus>('loading')
  const [backend, setBackend] = useState<VaultBackend>('local')
  const [key, setKey] = useState<KeyPair | null>(null)
  const [ephemeral, setEphemeral] = useState(false)
  const [identity, setIdentity] = useState<IdentityState | null>(null)
  const [identityLoading, setIdentityLoading] = useState(false)
  const [devices, setDevices] = useState<VaultDeviceKey[]>([])
  const [handle, setHandle] = useState('')
  const [error, setError] = useState('')
  const blobRef = useRef<string | null>(null)
  const payloadRef = useRef<VaultPayload | null>(null)
  const deviceSecretRef = useRef<string | null>(null)
  const extraSecretsRef = useRef<string[]>([])
  const guestSeedRef = useRef<string | null>(null)
  const guestKeyRef = useRef<KeyPair | null>(null)

  // Guests sign from memory so uploads work with zero setup; saving an
  // identity reuses the same key so earlier guest uploads become theirs.
  const startGuest = useCallback(() => {
    if (!guestKeyRef.current) {
      const seed = b64uEncode(randomBytes(32))
      guestSeedRef.current = seed
      guestKeyRef.current = keyPairFromSeed(b64uDecode(seed))
    }
    setKey(guestKeyRef.current)
    setEphemeral(true)
  }, [])

  const refreshHandle = useCallback(() => {
    setHandle(key ? (loadHandles()[key.publicKeyHex] ?? '') : '')
  }, [key])

  const refreshIdentity = useCallback(async () => {
    if (!key) return
    try {
      const state = await readIdentityFresh(key.publicKeyHex)
      const next = state ? (state as unknown as IdentityState) : null
      clearIdentityCache(key.publicKeyHex, next)
      setIdentity(next)
      setError('')
    } catch (e) {
      setError(friendlySocialError(e))
    }
  }, [key])

  const finishUnlock = useCallback(
    async (payload: VaultPayload, nextKey: KeyPair) => {
      payloadRef.current = payload
      setKey(nextKey)
      setEphemeral(false)
      guestKeyRef.current = null
      guestSeedRef.current = null
      setDevices(payload.devices ?? [])
      setHandle(loadHandles()[nextKey.publicKeyHex] ?? '')
      setStatus('unlocked')
      setIdentityLoading(true)
      try {
        const state = await readIdentityFresh(nextKey.publicKeyHex)
        const next = state ? (state as unknown as IdentityState) : null
        clearIdentityCache(nextKey.publicKeyHex, next)
        setIdentity(next)
      } catch (e) {
        setIdentity(null)
        setError(friendlySocialError(e))
      } finally {
        setIdentityLoading(false)
      }
      // Publish/refresh the recipient prekey bundle so senders can use
      // forward-secret v2 messages. Best effort: identity still unlocks offline.
      void withFreshSocial(
        (social) => social.ensurePrekeyBundle(nextKey, prekeyStoreFor(nextKey.publicKeyHex)),
        30_000,
      ).catch(() => {})
    },
    [],
  )

  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        const loaded = await loadVault()
        if (!alive) return
        blobRef.current = loaded.blob
        deviceSecretRef.current = loaded.deviceSecret
        setBackend(loaded.backend)
        if (loaded.blob && loaded.deviceSecret) {
          try {
            const payload = await decryptVault(loaded.blob, loaded.deviceSecret)
            if (!alive) return
            void finishUnlock(payload, keyPairFromSeed(b64uDecode(payload.seed)))
            return
          } catch {
            // Device secret no longer opens this vault; fall back to recovery unlock.
            deviceSecretRef.current = null
          }
        }
        if (!alive) return
        setStatus(loaded.blob ? 'locked' : 'no-vault')
      } catch (e) {
        if (!alive) return
        setError(friendlySocialError(e))
        setStatus('no-vault')
      }
      if (!alive) return
      startGuest()
    })()
    return () => {
      alive = false
    }
  }, [finishUnlock, startGuest])

  const unlock = useCallback(
    async (secret: string) => {
      if (!blobRef.current) throw Error('No identity vault exists on this node yet.')
      const { payload, pass } = await decryptAnyVault(blobRef.current, secret)
      const nextKey = keyPairFromSeed(b64uDecode(payload.seed))
      const recovery = canonicalSeed(payload.seed)
      const deviceSecret = newDeviceSecret()
      const extras = pass === recovery ? [] : [pass]
      try {
        // Upgrade legacy recovery/passphrase vaults so the next visit unlocks by itself.
        const blob = await encryptVaultV2(payload, recovery, deviceSecret, extras)
        const savedBackend = await saveVault(blob, deviceSecret, backend)
        blobRef.current = blob
        deviceSecretRef.current = deviceSecret
        extraSecretsRef.current = extras
        setBackend(savedBackend)
      } catch {
        // Unlock still works from the legacy blob even if the upgrade write fails.
      }
      await finishUnlock(payload, nextKey)
    },
    [backend, finishUnlock],
  )

  const create = useCallback(async (): Promise<CreateResult> => {
    const seedBytes = guestSeedRef.current ? b64uDecode(guestSeedRef.current) : randomBytes(32)
    const recovery = b64uEncode(seedBytes)
    const nextKey = keyPairFromSeed(seedBytes)
    guestKeyRef.current = null
    guestSeedRef.current = null
    const payload: VaultPayload = {
      v: 1,
      seed: recovery,
      devices: [],
      createdAt: Date.now(),
    }
    const deviceSecret = newDeviceSecret()
    const blob = await encryptVaultV2(payload, recovery, deviceSecret)
    const savedBackend = await saveVault(blob, deviceSecret, __FREEIMG_WEBSITE__ ? 'delegate' : 'local')
    blobRef.current = blob
    payloadRef.current = payload
    deviceSecretRef.current = deviceSecret
    extraSecretsRef.current = []
    setBackend(savedBackend)
    setKey(nextKey)
    setEphemeral(false)
    setDevices([])
    setHandle('')
    setIdentityLoading(false)
    setStatus('unlocked')
    const username = `user-${bytesToHex(randomBytes(4))}`
    let published = false
    let error: string | undefined
    try {
      const state = await writeSocialClient().publishIdentity(nextKey, {
        username,
        displayName: '',
        bio: '',
        links: [],
      })
      const next = state.state as unknown as IdentityState
      clearIdentityCache(nextKey.publicKeyHex, next)
      setIdentity(next)
      setError('')
      published = true
    } catch (e) {
      error = friendlySocialError(e)
    }
    void withFreshSocial(
      (social) => social.ensurePrekeyBundle(nextKey, prekeyStoreFor(nextKey.publicKeyHex)),
      30_000,
    ).catch(() => {})
    return { recovery, username, published, error }
  }, [])

  const importSeed = useCallback(
    async (recovery: string) => {
      const seedBytes = parseSeedInput(recovery)
      const pass = b64uEncode(seedBytes)
      const nextKey = keyPairFromSeed(seedBytes)
      const payload: VaultPayload = {
        v: 1,
        seed: pass,
        devices: [],
        createdAt: Date.now(),
      }
      const deviceSecret = newDeviceSecret()
      const blob = await encryptVaultV2(payload, pass, deviceSecret)
      const savedBackend = await saveVault(blob, deviceSecret, __FREEIMG_WEBSITE__ ? 'delegate' : 'local')
      blobRef.current = blob
      payloadRef.current = payload
      deviceSecretRef.current = deviceSecret
      extraSecretsRef.current = []
      setBackend(savedBackend)
      await finishUnlock(payload, nextKey)
    },
    [finishUnlock],
  )

  const lock = useCallback(async () => {
    if (!blobRef.current) return
    await saveVault(blobRef.current, null, backend)
    deviceSecretRef.current = null
    extraSecretsRef.current = []
    payloadRef.current = null
    setIdentity(null)
    setIdentityLoading(false)
    setDevices([])
    setHandle('')
    setStatus('locked')
    startGuest()
  }, [backend, startGuest])

  const resetVault = useCallback(async () => {
    await clearVault(backend)
    blobRef.current = null
    payloadRef.current = null
    deviceSecretRef.current = null
    extraSecretsRef.current = []
    setIdentity(null)
    setIdentityLoading(false)
    setDevices([])
    setHandle('')
    setError('')
    setStatus('no-vault')
    startGuest()
  }, [backend, startGuest])

  const publishProfile = useCallback(
    async (input: ProfileInput) => {
      if (!key) throw Error('Unlock or create an identity first.')
      const social = writeSocialClient()
      const base = {
        username: input.username.trim().toLowerCase(),
        displayName: (input.displayName ?? '').trim(),
        bio: (input.bio ?? '').trim(),
        links: input.links ?? [],
      }
      const avatar = cleanIdentityMedia(input.avatar, 'Avatar')
      const banner = cleanIdentityMedia(input.banner, 'Banner')
      let result
      if (identity && (avatar === null || banner === null)) {
        // Protocol updateIdentity always copies prev avatar/banner; rewrite the
        // identity with the next revision to drop a removed field.
        const prev = await readIdentityFresh(key.publicKeyHex)
        if (!prev) throw Error('Identity profile not found on the network yet.')
        const nextAvatar =
          avatar === null ? undefined : avatar !== undefined ? avatar : (prev.avatar as Obj | undefined)
        const nextBanner =
          banner === null ? undefined : banner !== undefined ? banner : (prev.banner as Obj | undefined)
        result = await social.publishIdentity(key, {
          ...base,
          devices: prev.devices as any,
          deviceEpoch: prev.deviceEpoch as number,
          revision: (prev.revision as number) + 1,
          ...(nextAvatar !== undefined ? { avatar: nextAvatar } : {}),
          ...(nextBanner !== undefined ? { banner: nextBanner } : {}),
        })
      } else {
        const clean: { username: string; displayName: string; bio: string; links: string[]; avatar?: Obj; banner?: Obj } = {
          ...base,
        }
        if (avatar !== undefined && avatar !== null) clean.avatar = avatar
        if (banner !== undefined && banner !== null) clean.banner = banner
        result = identity ? await social.updateIdentity(key, clean) : await social.publishIdentity(key, clean)
      }
      const next = result.state as unknown as IdentityState
      clearIdentityCache(key.publicKeyHex, next)
      setIdentity(next)
      return next
    },
    [key, identity],
  )

  const claimHandle = useCallback(
    async (handleName: string) => {
      if (!key) throw Error('Unlock or create an identity first.')
      const name = handleName.trim().toLowerCase()
      await writeSocialClient().claimHandle(name, key)
      saveHandle(key.publicKeyHex, name)
      setHandle(name)
    },
    [key],
  )

  const savePayload = useCallback(
    async (payload: VaultPayload, extra: string[] = []) => {
      const deviceSecret = deviceSecretRef.current ?? newDeviceSecret()
      const blob = await encryptVaultV2(
        payload,
        canonicalSeed(payload.seed),
        deviceSecret,
        [...extraSecretsRef.current, ...extra],
      )
      const savedBackend = await saveVault(blob, deviceSecret, backend)
      blobRef.current = blob
      payloadRef.current = payload
      deviceSecretRef.current = deviceSecret
      setBackend(savedBackend)
    },
    [backend],
  )

  const addDevice = useCallback(
    async (passphrase: string) => {
      if (!key || !blobRef.current) throw Error('Unlock your identity first.')
      const { payload, pass } = await decryptAnyVault(blobRef.current, passphrase)
      const deviceSeed = randomBytes(32)
      const deviceKey = keyPairFromSeed(deviceSeed)
      const device: VaultDeviceKey = { seed: b64uEncode(deviceSeed), pub: deviceKey.publicKeyHex }
      const next: VaultPayload = { ...payload, devices: [...(payload.devices ?? []), device] }
      const result = await writeSocialClient().grantDevice(key, key.publicKeyHex, device.pub)
      await savePayload(next, [pass])
      setDevices(next.devices ?? [])
      clearIdentityCache(key.publicKeyHex, result.state ? (result.state as unknown as IdentityState) : undefined)
      if (result.state) setIdentity(result.state as unknown as IdentityState)
      return device.pub
    },
    [key, savePayload],
  )

  const revokeDevice = useCallback(
    async (passphrase: string, devicePublicKey: string) => {
      if (!key || !blobRef.current) throw Error('Unlock your identity first.')
      const { payload, pass } = await decryptAnyVault(blobRef.current, passphrase)
      const next: VaultPayload = {
        ...payload,
        devices: (payload.devices ?? []).filter((d) => d.pub !== devicePublicKey),
      }
      const result = await writeSocialClient().revokeDevice(key, key.publicKeyHex, devicePublicKey)
      await savePayload(next, [pass])
      setDevices(next.devices ?? [])
      clearIdentityCache(key.publicKeyHex, result.state ? (result.state as unknown as IdentityState) : undefined)
      if (result.state) setIdentity(result.state as unknown as IdentityState)
    },
    [key, savePayload],
  )

  const exportRecovery = useCallback(() => {
    if (!key) throw Error('Unlock your identity first.')
    return payloadRef.current?.seed ?? b64uEncode(key.secretKey.slice(0, 32))
  }, [key])

  const value = useMemo<SessionValue>(
    () => ({
      status,
      backend,
      key,
      ephemeral,
      identity,
      identityLoading,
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
      ephemeral,
      identity,
      identityLoading,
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
