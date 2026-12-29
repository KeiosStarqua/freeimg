import { useEffect, useId, useState } from 'react'
import {
  CopyButton,
  ConfirmDialog,
  Toast,
} from '../ui/components.tsx'
import { Eye, EyeSlash, Key, LockKey } from '@phosphor-icons/react'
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
  const [tab, setTab] = useState<'create' | 'import'>('create')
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
  const [confirmRemove, setConfirmRemove] = useState(false)

  useEffect(() => {
    const id = session.identity
    if (!id) return
    setUsername(id.username)
    setDisplayName(id.displayName ?? '')
    setBio(id.bio ?? '')
    setLinksText((id.links ?? []).join('\n'))
  }, [session.identity?.publicKey, session.identity?.revision])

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

  if (session.status === 'loading') {
    return (
      <section className="f-card f-auth-card" aria-label="Identity">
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
            Enter the recovery key you saved when you created this identity. Older vaults use their
            vault passphrase. It signs your posts, comments, votes and messages.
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
              Unlock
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
        {notice && <Toast message={notice.message} tone={notice.tone} onDismiss={() => setNotice(null)} />}
        <ConfirmDialog
          open={confirmRemove}
          title="Remove the local vault?"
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
      <section className="f-card" aria-labelledby="identity-create-title">
        <div>
          <h2 id="identity-create-title" className="f-section-title">Create your identity</h2>
          <p className="f-hint">
            One click creates a new encrypted Ed25519 identity on this device. No account, no
            server — you can add a name, bio and pictures afterwards.
          </p>
        </div>
        <div className="f-row" role="tablist" aria-label="Identity setup">
          <button
            type="button"
            role="tab"
            className="f-chip"
            aria-selected={tab === 'create'}
            aria-pressed={tab === 'create'}
            onClick={() => setTab('create')}
          >
            New identity
          </button>
          <button
            type="button"
            role="tab"
            className="f-chip"
            aria-selected={tab === 'import'}
            aria-pressed={tab === 'import'}
            onClick={() => setTab('import')}
          >
            Import recovery key
          </button>
        </div>
        <form
          className="f-col"
          onSubmit={(e) => {
            e.preventDefault()
            if (tab === 'create') {
              void run(async () => {
                const result = await session.create()
                setJustCreated(true)
                setUsername(result.username)
                if (!result.published) {
                  throw Error(
                    `Identity created on this device, but publishing your profile didn't finish: ${
                      result.error ?? 'the Freenet node did not answer in time'
                    } Press Publish profile to retry.`,
                  )
                }
              }, 'Identity created.')
            } else {
              if (!recoveryInput.trim()) {
                setNotice({ message: 'Enter your recovery key.', tone: 'error' })
                return
              }
              void run(() => session.importSeed(recoveryInput), 'Recovery key imported.')
            }
          }}
        >
          {tab === 'import' ? (
            <label className="f-field">
              <span className="f-label">Recovery key</span>
              <input
                className="f-input f-mono"
                type="text"
                autoComplete="off"
                placeholder="64 hex or base64url seed"
                value={recoveryInput}
                onChange={(e) => setRecoveryInput(e.target.value)}
              />
              <span className="f-hint">64 hex characters or a 43-character base64url seed.</span>
            </label>
          ) : (
            <p className="f-hint">
              Your recovery key is shown right after creation — save it to unlock or restore this
              identity later.
            </p>
          )}
          <div className="f-actions">
            <button className="f-btn f-btn--primary" disabled={busy}>
              {tab === 'create'
                ? busy
                  ? 'Creating identity…'
                  : 'Create identity'
                : busy
                  ? 'Importing…'
                  : 'Import identity'}
            </button>
          </div>
        </form>
        {notice && <Toast message={notice.message} tone={notice.tone} onDismiss={() => setNotice(null)} />}
      </section>
    )
  }

  const identity = session.identity
  const ownerId = session.key?.publicKeyHex ?? ''
  return (
    <div className="f-col f-gap">
      {justCreated && (
        <section className="f-card" aria-labelledby="identity-save-recovery-title">
          <div>
            <h2 id="identity-save-recovery-title" className="f-section-title">
              Save your recovery key
            </h2>
            <p className="f-hint">
              You need this key to unlock this identity on this device again or restore it on
              another device. It is not stored in plain text anywhere and cannot be recovered for
              you.
            </p>
          </div>
          <p className="f-mono" style={{ overflowWrap: 'anywhere' }}>
            {session.exportRecovery()}
          </p>
          <div className="f-actions">
            <CopyButton
              value={session.exportRecovery()}
              label="Copy recovery key"
              copiedLabel="Copied"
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
      <section className="f-card" aria-labelledby="identity-profile-title">
        <div className="f-card-head f-card-head--row">
          <div>
            <h2 id="identity-profile-title" className="f-section-title">
              {identity ? `@${identity.username}` : 'Unpublished identity'}
            </h2>
            <p className="f-meta f-id-line">
              <span className="f-mono">{ownerId.slice(0, 16)}…{ownerId.slice(-6)}</span>
              <CopyButton value={ownerId} label="Copy ID" copiedLabel="Copied" />
            </p>
          </div>
          <div className="f-actions">
            <button type="button" className="f-btn f-btn--secondary" onClick={session.lock}>
              Lock
            </button>
          </div>
        </div>
        {!identity && (
          <div className="f-hint" role="status">
            {busy
              ? 'Publishing your identity to Freenet… this can take a few seconds while the node wakes up.'
              : 'This key is unlocked but has no published identity profile yet. Fill the form below and publish it so other people can see your author name.'}
          </div>
        )}

        <div className="f-media-settings">
          <div className="f-media-setting">
            <ImageUploadField
              ownerId={ownerId}
              kind="banner"
              label="Banner"
              description="Wide image shown at the top of your profile (max 1200×400)."
              value={identity?.banner}
              onUploaded={async (reference) => {
                try {
                  await session.publishProfile({ ...currentProfile(), banner: reference })
                  setNotice({ message: 'Banner updated on your identity.', tone: 'success' })
                } catch (e) {
                  setNotice({ message: friendlySocialError(e), tone: 'error' })
                  throw e
                }
              }}
            />
            {identity?.banner && (
              <button
                type="button"
                className="f-btn f-btn--ghost f-btn--sm"
                disabled={busy}
                onClick={() =>
                  void run(async () => {
                    await session.publishProfile({ ...currentProfile(), banner: null })
                  }, 'Banner removed.')
                }
              >
                Remove banner
              </button>
            )}
          </div>
          <div className="f-media-setting f-media-setting--avatar">
            <ImageUploadField
              ownerId={ownerId}
              kind="avatar"
              label="Avatar"
              description="Square image (max 256×256) shown next to your posts and comments."
              value={identity?.avatar}
              onUploaded={async (reference) => {
                try {
                  await session.publishProfile({ ...currentProfile(), avatar: reference })
                  setNotice({ message: 'Avatar updated on your identity.', tone: 'success' })
                } catch (e) {
                  setNotice({ message: friendlySocialError(e), tone: 'error' })
                  throw e
                }
              }}
            />
            {identity?.avatar && (
              <button
                type="button"
                className="f-btn f-btn--ghost f-btn--sm"
                disabled={busy}
                onClick={() =>
                  void run(async () => {
                    await session.publishProfile({ ...currentProfile(), avatar: null })
                  }, 'Avatar removed.')
                }
              >
                Remove avatar
              </button>
            )}
          </div>
        </div>

        <form
          className="f-col"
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
          <label className="f-field">
            <span className="f-label">Bio</span>
            <textarea className="f-textarea" value={bio} onChange={(e) => setBio(e.target.value)} />
          </label>
          <label className="f-field">
            <span className="f-label">Links (one per line)</span>
            <textarea
              className="f-textarea f-textarea--short"
              value={linksText}
              onChange={(e) => setLinksText(e.target.value)}
            />
          </label>
          <div className="f-actions">
            <button className="f-btn f-btn--primary" disabled={busy}>
              {identity ? 'Update profile' : 'Publish profile'}
            </button>
          </div>
        </form>

        {identity && (
          <div className="f-handle-row">
            <div>
              <span className="f-label">Handle</span>
              <p className="f-meta">
                {session.handle ? (
                  <span className="f-chip-label">@{session.handle}</span>
                ) : (
                  'No handle claimed on this device yet.'
                )}
              </p>
            </div>
            <form
              className="f-row"
              onSubmit={(e) => {
                e.preventDefault()
                const h = handleInput.trim().toLowerCase()
                if (!HANDLE.test(h)) {
                  setNotice({
                    message: 'Handle must be 3–32 lowercase letters, digits or underscore.',
                    tone: 'error',
                  })
                  return
                }
                void run(() => session.claimHandle(h), 'Handle claim published.')
              }}
            >
              <input
                className="f-input"
                style={{ maxWidth: '13rem' }}
                placeholder="claim handle"
                aria-label="Handle to claim"
                value={handleInput}
                onChange={(e) => setHandleInput(e.target.value)}
              />
              <button className="f-btn f-btn--secondary" disabled={busy || !handleInput.trim()}>
                Claim
              </button>
            </form>
          </div>
        )}
      </section>

      <section className="f-card" aria-labelledby="identity-vault-title">
        <div className="f-card-head">
          <h2 id="identity-vault-title" className="f-section-title">Vault &amp; recovery</h2>
          <p className="f-hint">
            Storage:{' '}
            {session.backend === 'delegate'
              ? 'Freenet user-vault delegate (per-website node secret store)'
              : 'browser local storage (dev loopback mode)'}
            . The recovery key and seed never leave this page unencrypted.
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
          <button
            type="button"
            className="f-btn f-btn--danger"
            disabled={busy}
            onClick={() => setConfirmRemove(true)}
          >
            Remove vault
          </button>
        </div>
        {revealRecovery && (
          <p className="f-recovery-code f-mono">{session.exportRecovery()}</p>
        )}

        <details className="f-details f-advanced">
          <summary>Device keys ({session.devices.length})</summary>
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
      </section>

      {notice && <Toast message={notice.message} tone={notice.tone} onDismiss={() => setNotice(null)} />}
      <ConfirmDialog
        open={confirmRemove}
        title="Remove the local vault?"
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
