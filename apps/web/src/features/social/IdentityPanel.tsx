import { useEffect, useId, useState } from 'react'
import {
  CopyButton,
  ConfirmDialog,
  Toast,
} from '../ui/components.tsx'
import {
  DeviceMobile,
  Eye,
  EyeSlash,
  Key,
  LockKey,
  ShieldCheck,
  UserCirclePlus,
} from '@phosphor-icons/react'
import { IdentityAvatar } from './components.tsx'
import { ImageUploadField } from './ImageUploadField.tsx'
import { useSession } from './session.tsx'
import { friendlySocialError } from './transport.ts'

type Notice = { message: string; tone: 'success' | 'error' | 'info' }

const USERNAME = /^[a-z0-9_.-]{1,32}$/
const HANDLE = /^[a-z0-9_]{3,32}$/

function splitLinks(text: string) {
  return text
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)
}

function PasswordInput({
  label,
  value,
  onChange,
  autoComplete,
  placeholder,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  autoComplete?: string
  placeholder?: string
}) {
  const id = useId()
  const [show, setShow] = useState(false)
  return (
    <label className="f-field" htmlFor={id}>
      <span className="f-label">{label}</span>
      <span className="f-input-wrap">
        <input
          id={id}
          className="f-input f-input--with-action"
          type={show ? 'text' : 'password'}
          autoComplete={autoComplete}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        <button
          type="button"
          className="f-input-action"
          onClick={() => setShow((v) => !v)}
          aria-label={show ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          title={show ? 'Hide' : 'Show'}
        >
          {show ? <EyeSlash size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
        </button>
      </span>
    </label>
  )
}

export function IdentityPanel() {
  const session = useSession()
  const [notice, setNotice] = useState<Notice | null>(null)
  const [busy, setBusy] = useState(false)
  const [showImport, setShowImport] = useState(false)
  const [passphrase, setPassphrase] = useState('')
  const [recoveryInput, setRecoveryInput] = useState('')
  const [justCreated, setJustCreated] = useState(false)
  const [username, setUsername] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [bio, setBio] = useState('')
  const [linksText, setLinksText] = useState('')
  const [handleInput, setHandleInput] = useState('')
  const [devicePass, setDevicePass] = useState('')
  const [revealRecovery, setRevealRecovery] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const [confirmRemove, setConfirmRemove] = useState(false)
  const [confirmLock, setConfirmLock] = useState(false)

  useEffect(() => {
    const id = session.identity
    if (!id) return
    setUsername(id.username)
    setDisplayName(id.displayName ?? '')
    setBio(id.bio ?? '')
    setLinksText((id.links ?? []).join('\n'))
    if ((id.bio ?? '').trim() || (id.links?.length ?? 0) > 0) setMoreOpen(true)
  }, [session.identity?.publicKey, session.identity?.revision])

  useEffect(() => {
    if (session.handle) setMoreOpen(true)
  }, [session.handle])

  async function run(action: () => Promise<void>, success: string) {
    setBusy(true)
    setNotice(null)
    try {
      await action()
      setNotice({ message: success, tone: 'success' })
    } catch (e) {
      setNotice({ message: friendlySocialError(e), tone: 'error' })
    } finally {
      setBusy(false)
    }
  }

  function currentProfile() {
    return {
      username: username.trim().toLowerCase(),
      displayName: displayName.trim(),
      bio: bio.trim(),
      links: splitLinks(linksText),
    }
  }

  function validateProfile() {
    const name = username.trim().toLowerCase()
    if (!USERNAME.test(name)) {
      setNotice({
        message: 'Username must be 1–32 lowercase letters, digits, dot, dash or underscore.',
        tone: 'error',
      })
      return null
    }
    const links = splitLinks(linksText)
    if (links.length > 16 || links.some((l) => l.length > 256)) {
      setNotice({ message: 'Up to 16 links, each at most 256 bytes.', tone: 'error' })
      return null
    }
    return { ...currentProfile(), links }
  }

  if (
    session.status === 'loading' ||
    (session.status === 'unlocked' && session.identityLoading)
  ) {
    return (
      <section className="f-card f-auth-card" aria-label="Identity" aria-busy="true">
        <span className="f-visually-hidden" role="status">
          Opening your saved identity…
        </span>
        <div className="f-skeleton f-skeleton-line" style={{ width: '42%' }} />
        <div className="f-skeleton f-skeleton-line f-skeleton-line--sm" style={{ width: '72%' }} />
        <div className="f-skeleton f-skeleton-line f-skeleton-line--sm" style={{ width: '56%' }} />
      </section>
    )
  }

  if (session.status === 'locked') {
    return (
      <section className="f-card f-auth-card" aria-labelledby="identity-unlock-title">
        <div className="f-auth-head">
          <span className="f-auth-icon" aria-hidden="true">
            <LockKey size={24} />
          </span>
          <h2 id="identity-unlock-title" className="f-section-title">Unlock your identity</h2>
          <p className="f-hint">
            This device has a saved identity vault. Enter the recovery key you saved when you
            created it (older vaults use their passphrase). After this one-time unlock, this
            device will sign you in automatically.
          </p>
        </div>
        <form
          className="f-col"
          onSubmit={(e) => {
            e.preventDefault()
            void run(() => session.unlock(passphrase), 'Identity unlocked.')
          }}
        >
          <PasswordInput
            label="Recovery key"
            value={passphrase}
            onChange={setPassphrase}
            autoComplete="off"
            placeholder="Your recovery key or passphrase"
          />
          <div className="f-actions">
            <button className="f-btn f-btn--primary" disabled={busy || !passphrase}>
              {busy ? 'Unlocking…' : 'Unlock'}
            </button>
            <button
              type="button"
              className="f-btn f-btn--ghost f-btn--danger-text"
              disabled={busy}
              onClick={() => setConfirmRemove(true)}
            >
              Remove vault
            </button>
          </div>
        </form>
        <p className="f-hint">
          Lost your recovery key? Remove the vault to start fresh — posts and images already
          published on Freenet stay online.
        </p>
        {notice && <Toast message={notice.message} tone={notice.tone} onDismiss={() => setNotice(null)} />}
        <ConfirmDialog
          open={confirmRemove}
          title="Remove saved identity from this device?"
          confirmLabel="Remove vault"
          busy={busy}
          onClose={() => setConfirmRemove(false)}
          onConfirm={() => {
            setConfirmRemove(false)
            setJustCreated(false)
            void run(() => session.resetVault(), 'Local vault removed.')
          }}
        >
          <p className="f-hint">
            You will need your recovery key to restore this identity. Nothing published on Freenet is erased.
          </p>
        </ConfirmDialog>
      </section>
    )
  }

  if (session.status === 'no-vault') {
    return (
      <section className="f-card f-identity-welcome" aria-labelledby="identity-create-title">
        <div className="f-identity-welcome-head">
          <span className="f-auth-icon" aria-hidden="true">
            <UserCirclePlus size={26} />
          </span>
          <div>
            <h2 id="identity-create-title" className="f-section-title">Create your identity</h2>
            <p className="f-hint">
              One click gives you a signed profile on Freenet. No password, no email — you stay
              signed in automatically on this device, and your guest uploads stay linked to it.
            </p>
          </div>
        </div>
        <div className="f-actions">
          <button
            type="button"
            className="f-btn f-btn--primary"
            disabled={busy}
            onClick={() =>
              void run(async () => {
                const result = await session.create()
                setJustCreated(true)
                setUsername(result.username)
                if (!result.published) {
                  throw Error(
                    `Identity created on this device, but publishing your profile didn't finish: ${
                      result.error ?? 'the Freenet node did not answer in time'
                    } Press Save profile to retry.`,
                  )
                }
              }, 'Identity created.')
            }
          >
            {busy ? 'Creating identity…' : 'Create identity'}
          </button>
          <button
            type="button"
            className="f-btn f-btn--secondary"
            aria-expanded={showImport}
            onClick={() => setShowImport((v) => !v)}
          >
            <Key size={16} aria-hidden="true" />
            Use a recovery key
          </button>
        </div>
        {showImport && (
          <form
            className="f-col f-identity-restore"
            onSubmit={(e) => {
              e.preventDefault()
              if (!recoveryInput.trim()) {
                setNotice({ message: 'Enter your recovery key.', tone: 'error' })
                return
              }
              void run(async () => {
                await session.importSeed(recoveryInput)
                setShowImport(false)
              }, 'Recovery key imported.')
            }}
          >
            <PasswordInput
              label="Recovery key"
              value={recoveryInput}
              onChange={setRecoveryInput}
              autoComplete="off"
              placeholder="64 hex or base64url seed"
            />
            <span className="f-hint">64 hex characters or a 43-character base64url seed.</span>
            <div className="f-actions">
              <button className="f-btn f-btn--primary" disabled={busy}>
                {busy ? 'Importing…' : 'Import identity'}
              </button>
            </div>
          </form>
        )}
        {notice && <Toast message={notice.message} tone={notice.tone} onDismiss={() => setNotice(null)} />}
      </section>
    )
  }

  const identity = session.identity
  const ownerId = session.key?.publicKeyHex ?? ''
  const displayLabel = identity
    ? identity.displayName?.trim() || `@${identity.username}`
    : 'Unpublished identity'
  const savedProfile = identity
    ? {
        username: identity.username,
        displayName: identity.displayName ?? '',
        bio: identity.bio ?? '',
        links: identity.links ?? [],
      }
    : null
  const profileDirty = !savedProfile || JSON.stringify(currentProfile()) !== JSON.stringify(savedProfile)

  function claimHandle() {
    const h = handleInput.trim().toLowerCase()
    if (!HANDLE.test(h)) {
      setNotice({
        message: 'Handle must be 3–32 lowercase letters, digits or underscore.',
        tone: 'error',
      })
      return
    }
    void run(() => session.claimHandle(h), 'Handle claim published.')
  }

  return (
    <div className="f-col f-gap">
      {justCreated && (
        <section className="f-card f-recovery-card" aria-labelledby="identity-save-recovery-title">
          <div className="f-card-head">
            <h2 id="identity-save-recovery-title" className="f-section-title">
              Save your recovery key
            </h2>
            <p className="f-hint">
              You stay signed in on this device. Keep this key somewhere safe — it is the only way
              to restore your identity if you switch devices or lock this one.
            </p>
          </div>
          <p className="f-recovery-code f-mono">{session.exportRecovery()}</p>
          <div className="f-actions">
            <CopyButton
              value={session.exportRecovery()}
              label="Copy recovery key"
              copiedLabel="Copied"
              variant="primary"
            />
            <button
              type="button"
              className="f-btn f-btn--secondary"
              onClick={() => setJustCreated(false)}
            >
              I saved it
            </button>
          </div>
        </section>
      )}

      <section className="f-card f-settings-card" aria-labelledby="identity-profile-title">
        <div className="f-identity-head">
          <IdentityAvatar
            identityId={ownerId}
            size={56}
            link={false}
            fallbackLabel={identity?.displayName || identity?.username || 'New identity'}
          />
          <div className="f-identity-head-text">
            <h2 id="identity-profile-title" className="f-section-title">{displayLabel}</h2>
            <p className="f-meta f-id-line">
              {identity && <span>@{identity.username}</span>}
              <span className="f-mono">{ownerId.slice(0, 16)}…{ownerId.slice(-6)}</span>
              <CopyButton value={ownerId} label="Copy ID" copiedLabel="Copied" />
            </p>
          </div>
        </div>

        {!identity && (
          <div className="f-notice" role="status">
            {busy
              ? 'Publishing your identity to Freenet… this can take a few seconds while the node wakes up.'
              : session.error
                ? `Your profile did not load from this Freenet node yet (${session.error}). You can still edit it below and save to republish.`
                : 'This key is unlocked but has no published profile yet. Fill the form below and save it so people can see your name.'}
          </div>
        )}

        <div className="f-media-settings">
          <ImageUploadField
            ownerId={ownerId}
            kind="banner"
            label="Banner"
            description="Wide image at the top of your profile (max 1200×400)."
            value={identity?.banner}
            disabled={busy}
            onUploaded={async (reference) => {
              try {
                await session.publishProfile({ ...currentProfile(), banner: reference })
                setNotice({ message: 'Banner updated on your identity.', tone: 'success' })
              } catch (e) {
                setNotice({ message: friendlySocialError(e), tone: 'error' })
                throw e
              }
            }}
            onRemove={() =>
              void run(async () => {
                await session.publishProfile({ ...currentProfile(), banner: null })
              }, 'Banner removed.')
            }
          />
          <ImageUploadField
            ownerId={ownerId}
            kind="avatar"
            label="Avatar"
            description="Square image next to your posts and comments (max 256×256)."
            value={identity?.avatar}
            disabled={busy}
            onUploaded={async (reference) => {
              try {
                await session.publishProfile({ ...currentProfile(), avatar: reference })
                setNotice({ message: 'Avatar updated on your identity.', tone: 'success' })
              } catch (e) {
                setNotice({ message: friendlySocialError(e), tone: 'error' })
                throw e
              }
            }}
            onRemove={() =>
              void run(async () => {
                await session.publishProfile({ ...currentProfile(), avatar: null })
              }, 'Avatar removed.')
            }
          />
        </div>

        <form
          className="f-col f-settings-form"
          onSubmit={(e) => {
            e.preventDefault()
            const profile = validateProfile()
            if (!profile) return
            void run(
              async () => {
                await session.publishProfile(profile)
              },
              identity
                ? 'Profile updated on the social contract.'
                : 'Identity published on the social contract.',
            )
          }}
        >
          <div className="f-grid-2">
            <label className="f-field">
              <span className="f-label">Username</span>
              <input
                className="f-input"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </label>
            <label className="f-field">
              <span className="f-label">Display name</span>
              <input
                className="f-input"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </label>
          </div>

          <details
            className="f-details f-settings-details"
            open={moreOpen}
            onToggle={(e) => setMoreOpen(e.currentTarget.open)}
          >
            <summary>
              Bio, links &amp; handle
              {session.handle && <span className="f-chip-label">@{session.handle}</span>}
            </summary>
            <div className="f-col f-settings-details-body">
              <label className="f-field">
                <span className="f-label">Bio</span>
                <textarea
                  className="f-textarea"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                />
              </label>
              <label className="f-field">
                <span className="f-label">Links (one per line)</span>
                <textarea
                  className="f-textarea f-textarea--short"
                  value={linksText}
                  onChange={(e) => setLinksText(e.target.value)}
                />
              </label>
              {identity && (
                <div className="f-handle-row">
                  <div>
                    <span className="f-label">Handle</span>
                    <p className="f-meta">
                      {session.handle
                        ? `@${session.handle} is claimed on this device.`
                        : 'No handle claimed on this device yet.'}
                    </p>
                  </div>
                  <div className="f-row">
                    <input
                      className="f-input f-handle-input"
                      placeholder="claim handle"
                      aria-label="Handle to claim"
                      value={handleInput}
                      onChange={(e) => setHandleInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          claimHandle()
                        }
                      }}
                    />
                    <button
                      type="button"
                      className="f-btn f-btn--secondary"
                      disabled={busy || !handleInput.trim()}
                      onClick={claimHandle}
                    >
                      Claim
                    </button>
                  </div>
                </div>
              )}
            </div>
          </details>

          <div className="f-form-footer">
            <span className="f-hint">
              {busy
                ? 'Publishing…'
                : identity
                  ? profileDirty
                    ? 'Unsaved changes'
                    : 'Profile is up to date.'
                  : 'Publish so other people can see your name.'}
            </span>
            <button className="f-btn f-btn--primary" disabled={busy || !profileDirty}>
              {identity ? 'Save profile' : 'Publish profile'}
            </button>
          </div>
        </form>
      </section>

      <section className="f-card f-settings-card" aria-labelledby="identity-vault-title">
        <div className="f-card-head">
          <h2 id="identity-vault-title" className="f-section-title">
            <ShieldCheck size={20} aria-hidden="true" />
            Vault &amp; recovery
          </h2>
          <p className="f-hint">
            Your identity is encrypted and stored in the{' '}
            {session.backend === 'delegate'
              ? 'Freenet user-vault delegate on this node'
              : 'browser local storage (dev mode)'}
            . Keep the recovery key for another device or if you lock this one.
          </p>
        </div>
        <div className="f-actions">
          <button
            type="button"
            className="f-btn f-btn--secondary"
            onClick={() => setRevealRecovery((v) => !v)}
            aria-expanded={revealRecovery}
          >
            <Key size={16} aria-hidden="true" />
            {revealRecovery ? 'Hide recovery key' : 'Show recovery key'}
          </button>
          {revealRecovery && (
            <CopyButton value={session.exportRecovery()} label="Copy recovery key" copiedLabel="Copied" />
          )}
        </div>
        {revealRecovery && (
          <p className="f-recovery-code f-mono">{session.exportRecovery()}</p>
        )}

        <details className="f-details f-advanced">
          <summary>
            <DeviceMobile size={16} aria-hidden="true" />
            Device keys ({session.devices.length})
          </summary>
          <div className="f-col f-advanced-body">
            <p className="f-hint">
              Device keys sign identity updates while the root key stays offline. Device secrets are
              stored inside this encrypted vault.
            </p>
            <label className="f-field">
              <span className="f-label">Recovery key or passphrase for device changes</span>
              <input
                className="f-input"
                type="password"
                autoComplete="current-password"
                value={devicePass}
                onChange={(e) => setDevicePass(e.target.value)}
              />
            </label>
            <div className="f-actions">
              <button
                type="button"
                className="f-btn f-btn--secondary"
                disabled={busy || !devicePass}
                onClick={() =>
                  void run(async () => {
                    const pub = await session.addDevice(devicePass)
                    setDevicePass('')
                    setNotice({ message: `Device key granted: ${pub.slice(0, 16)}…`, tone: 'success' })
                  }, 'Device key granted on the identity contract.')
                }
              >
                Grant new device key
              </button>
            </div>
            {session.devices.length > 0 && (
              <ul className="f-list">
                {session.devices.map((d) => (
                  <li key={d.pub} className="f-device-row">
                    <span className="f-mono">{d.pub}</span>
                    <button
                      type="button"
                      className="f-btn f-btn--danger f-btn--sm"
                      disabled={busy || !devicePass}
                      onClick={() =>
                        void run(() => session.revokeDevice(devicePass, d.pub), 'Device key revoked.')
                      }
                    >
                      Revoke
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {identity?.devices && identity.devices.length > 0 && (
              <p className="f-hint">
                Contract device grants: {identity.devices.length} · epoch {identity.deviceEpoch}
              </p>
            )}
          </div>
        </details>

        <div className="f-vault-danger">
          <p className="f-hint">
            Locking disables automatic unlock on this device until you enter your recovery key again.
          </p>
          <div className="f-actions">
            <button
              type="button"
              className="f-btn f-btn--secondary"
              disabled={busy}
              onClick={() => setConfirmLock(true)}
            >
              <LockKey size={16} aria-hidden="true" />
              Lock on this device
            </button>
            <button
              type="button"
              className="f-btn f-btn--danger"
              disabled={busy}
              onClick={() => setConfirmRemove(true)}
            >
              Remove vault
            </button>
          </div>
        </div>
      </section>

      {notice && <Toast message={notice.message} tone={notice.tone} onDismiss={() => setNotice(null)} />}
      <ConfirmDialog
        open={confirmLock}
        title="Lock this identity?"
        confirmLabel="Lock identity"
        busy={busy}
        onClose={() => setConfirmLock(false)}
        onConfirm={() => {
          setConfirmLock(false)
          void run(() => session.lock(), 'Identity locked on this device.')
        }}
      >
        <p className="f-hint">
          Automatic unlock will be off on this device. Enter your recovery key to unlock it again.
        </p>
      </ConfirmDialog>
      <ConfirmDialog
        open={confirmRemove}
        title="Remove saved identity from this device?"
        confirmLabel="Remove vault"
        busy={busy}
        onClose={() => setConfirmRemove(false)}
        onConfirm={() => {
          setConfirmRemove(false)
          setJustCreated(false)
          void run(() => session.resetVault(), 'Local vault removed.')
        }}
      >
        <p className="f-hint">
          Keep your recovery key before removing the vault. Published contracts and images on Freenet
          remain and cannot be erased.
        </p>
      </ConfirmDialog>
    </div>
  )
}
