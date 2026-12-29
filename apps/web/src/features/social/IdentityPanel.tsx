import { useEffect, useState } from 'react'
import { CopyButton, Toast } from '../ui/components.tsx'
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

export function IdentityPanel() {
  const session = useSession()
  const [notice, setNotice] = useState<Notice | null>(null)
  const [busy, setBusy] = useState(false)
  const [tab, setTab] = useState<'create' | 'import'>('create')
  const [passphrase, setPassphrase] = useState('')
  const [confirm, setConfirm] = useState('')
  const [recoveryInput, setRecoveryInput] = useState('')
  const [username, setUsername] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [bio, setBio] = useState('')
  const [linksText, setLinksText] = useState('')
  const [handleInput, setHandleInput] = useState('')
  const [devicePass, setDevicePass] = useState('')
  const [revealRecovery, setRevealRecovery] = useState(false)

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

  function validPass() {
    if (passphrase.length < 8) throw Error('Use a passphrase of at least 8 characters.')
    if (tab === 'create' && passphrase !== confirm) throw Error('Passphrases do not match.')
    return passphrase
  }

  if (session.status === 'loading') {
    return (
      <section className="f-card" aria-label="Identity">
        <p className="f-hint">Looking for an identity vault on this node…</p>
      </section>
    )
  }

  if (session.status === 'locked') {
    return (
      <section className="f-card" aria-labelledby="identity-unlock-title">
        <div>
          <h2 id="identity-unlock-title" className="f-section-title">Unlock your identity</h2>
          <p className="f-hint">
            The encrypted vault is stored in the {session.backend === 'delegate' ? 'Freenet node user-vault delegate' : 'browser local storage'}.
            Your Ed25519 key signs posts, comments, votes and messages from this identity.
          </p>
        </div>
        <form
          className="f-col"
          onSubmit={(e) => {
            e.preventDefault()
            void run(() => session.unlock(passphrase), 'Identity unlocked.')
          }}
        >
          <label className="f-field">
            <span className="f-label">Vault passphrase</span>
            <input
              className="f-input"
              type="password"
              autoComplete="current-password"
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
            />
          </label>
          <div className="f-actions">
            <button className="f-btn f-btn--primary" disabled={busy || !passphrase}>
              Unlock
            </button>
            <button
              type="button"
              className="f-btn f-btn--danger"
              disabled={busy}
              onClick={() => {
                if (!window.confirm('Remove the local vault? You will need your recovery key to restore this identity.')) return
                void run(() => session.resetVault(), 'Local vault removed.')
              }}
            >
              Remove vault
            </button>
          </div>
        </form>
        {notice && <Toast message={notice.message} tone={notice.tone} onDismiss={() => setNotice(null)} />}
      </section>
    )
  }

  if (session.status === 'no-vault') {
    return (
      <section className="f-card" aria-labelledby="identity-create-title">
        <div>
          <h2 id="identity-create-title" className="f-section-title">Create or import an identity</h2>
          <p className="f-hint">
            An identity is a self-sovereign Ed25519 keypair. The vault is encrypted in the browser (PBKDF2 + AES-256-GCM) and kept in the Freenet user-vault delegate in website mode.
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
              const name = username.trim().toLowerCase()
              if (!USERNAME.test(name)) {
                setNotice({ message: 'Username must be 1–32 lowercase letters, digits, dot, dash or underscore.', tone: 'error' })
                return
              }
              const handle = handleInput.trim().toLowerCase()
              if (handle && !HANDLE.test(handle)) {
                setNotice({ message: 'Handle must be 3–32 lowercase letters, digits or underscore.', tone: 'error' })
                return
              }
              const pw = (() => {
                try {
                  return validPass()
                } catch (err) {
                  setNotice({ message: friendlySocialError(err), tone: 'error' })
                  return ''
                }
              })()
              if (!pw) return
              void run(
                () =>
                  session.create(
                    pw,
                    {
                      username: name,
                      displayName: displayName.trim(),
                      bio: bio.trim(),
                      links: splitLinks(linksText),
                    },
                    handle || undefined,
                  ),
                'Identity created and published.',
              )
            } else {
              const pw = (() => {
                try {
                  return validPass()
                } catch (err) {
                  setNotice({ message: friendlySocialError(err), tone: 'error' })
                  return ''
                }
              })()
              if (!pw) return
              void run(() => session.importSeed(pw, recoveryInput), 'Recovery key imported.')
            }
          }}
        >
          {tab === 'import' ? (
            <label className="f-field">
              <span className="f-label">Recovery key (64 hex or 32-byte base64url seed)</span>
              <input
                className="f-input f-mono"
                type="text"
                autoComplete="off"
                value={recoveryInput}
                onChange={(e) => setRecoveryInput(e.target.value)}
              />
            </label>
          ) : (
            <>
              <label className="f-field">
                <span className="f-label">Username</span>
                <input
                  className="f-input"
                  type="text"
                  autoComplete="username"
                  placeholder="alice"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </label>
              <div className="f-grid-2">
                <label className="f-field">
                  <span className="f-label">Display name (optional)</span>
                  <input className="f-input" type="text" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
                </label>
                <label className="f-field">
                  <span className="f-label">Handle claim (optional)</span>
                  <input
                    className="f-input"
                    type="text"
                    placeholder="alice_art"
                    value={handleInput}
                    onChange={(e) => setHandleInput(e.target.value)}
                  />
                </label>
              </div>
              <label className="f-field">
                <span className="f-label">Bio (optional)</span>
                <textarea className="f-textarea" value={bio} onChange={(e) => setBio(e.target.value)} />
              </label>
              <label className="f-field">
                <span className="f-label">Links (optional, one per line)</span>
                <textarea className="f-textarea" value={linksText} onChange={(e) => setLinksText(e.target.value)} />
              </label>
            </>
          )}
          <div className="f-grid-2">
            <label className="f-field">
              <span className="f-label">Vault passphrase (min 8 characters)</span>
              <input
                className="f-input"
                type="password"
                autoComplete="new-password"
                value={passphrase}
                onChange={(e) => setPassphrase(e.target.value)}
              />
            </label>
            {tab === 'create' && (
              <label className="f-field">
                <span className="f-label">Confirm passphrase</span>
                <input
                  className="f-input"
                  type="password"
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                />
              </label>
            )}
          </div>
          <div className="f-actions">
            <button className="f-btn f-btn--primary" disabled={busy}>
              {tab === 'create' ? 'Create identity' : 'Import identity'}
            </button>
          </div>
        </form>
        {notice && <Toast message={notice.message} tone={notice.tone} onDismiss={() => setNotice(null)} />}
      </section>
    )
  }

  const identity = session.identity
  return (
    <div className="f-col f-gap">
      <section className="f-card" aria-labelledby="identity-profile-title">
        <div className="f-row" style={{ justifyContent: 'space-between' }}>
          <div>
            <h2 id="identity-profile-title" className="f-section-title">
              {identity ? `@${identity.username}` : 'Unpublished identity'}
            </h2>
            <p className="f-hint">
              {session.key?.publicKeyHex}
            </p>
          </div>
          <div className="f-actions">
            <CopyButton value={session.key?.publicKeyHex ?? ''} label="Copy identity ID" />
            <button type="button" className="f-btn" onClick={session.lock}>
              Lock
            </button>
          </div>
        </div>
        {!identity && (
          <p className="f-hint">
            This key is unlocked but has no published identity profile yet. Fill the form below and publish it so other people can see your author name.
          </p>
        )}
        <form
          className="f-col"
          onSubmit={(e) => {
            e.preventDefault()
            const name = username.trim().toLowerCase()
            if (!USERNAME.test(name)) {
              setNotice({ message: 'Username must be 1–32 lowercase letters, digits, dot, dash or underscore.', tone: 'error' })
              return
            }
            const links = splitLinks(linksText)
            if (links.length > 16 || links.some((l) => l.length > 256)) {
              setNotice({ message: 'Up to 16 links, each at most 256 bytes.', tone: 'error' })
              return
            }
            void run(
              async () => {
                await session.publishProfile({ username: name, displayName: displayName.trim(), bio: bio.trim(), links })
              },
              identity ? 'Profile updated on the social contract.' : 'Identity published on the social contract.',
            )
          }}
        >
          <div className="f-grid-2">
            <label className="f-field">
              <span className="f-label">Username</span>
              <input className="f-input" type="text" value={username} onChange={(e) => setUsername(e.target.value)} />
            </label>
            <label className="f-field">
              <span className="f-label">Display name</span>
              <input className="f-input" type="text" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
            </label>
          </div>
          <label className="f-field">
            <span className="f-label">Bio</span>
            <textarea className="f-textarea" value={bio} onChange={(e) => setBio(e.target.value)} />
          </label>
          <label className="f-field">
            <span className="f-label">Links (one per line)</span>
            <textarea className="f-textarea" value={linksText} onChange={(e) => setLinksText(e.target.value)} />
          </label>
          <div className="f-actions">
            <button className="f-btn f-btn--primary" disabled={busy}>
              {identity ? 'Update profile' : 'Publish profile'}
            </button>
          </div>
        </form>
        {identity && (
          <div className="f-row">
            <span className="f-label">Handle:</span>
            <span className="f-meta">{session.handle ? '@' + session.handle : 'none claimed on this device'}</span>
            <form
              className="f-row"
              onSubmit={(e) => {
                e.preventDefault()
                const h = handleInput.trim().toLowerCase()
                if (!HANDLE.test(h)) {
                  setNotice({ message: 'Handle must be 3–32 lowercase letters, digits or underscore.', tone: 'error' })
                  return
                }
                void run(() => session.claimHandle(h), 'Handle claim published.')
              }}
            >
              <input
                className="f-input"
                style={{ maxWidth: '14rem' }}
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
        {notice && <Toast message={notice.message} tone={notice.tone} onDismiss={() => setNotice(null)} />}
      </section>

      <section className="f-card" aria-labelledby="identity-vault-title">
        <h2 id="identity-vault-title" className="f-section-title">Vault &amp; recovery</h2>
        <p className="f-hint">
          Storage: {session.backend === 'delegate' ? 'Freenet user-vault delegate (per-website node secret store)' : 'browser local storage (dev loopback mode)'}. The passphrase and seed never leave this page unencrypted.
        </p>
        <div className="f-actions">
          <button type="button" className="f-btn f-btn--secondary" onClick={() => setRevealRecovery((v) => !v)}>
            {revealRecovery ? 'Hide recovery key' : 'Show recovery key'}
          </button>
          {revealRecovery && <CopyButton value={session.exportRecovery()} label="Copy recovery key" />}
          <button
            type="button"
            className="f-btn f-btn--danger"
            disabled={busy}
            onClick={() => {
              if (!window.confirm('Remove the local vault? Keep your recovery key first.')) return
              void run(() => session.resetVault(), 'Local vault removed.')
            }}
          >
            Remove vault
          </button>
        </div>
        {revealRecovery && (
          <p className="f-mono" style={{ overflowWrap: 'anywhere' }}>{session.exportRecovery()}</p>
        )}

        <h3 className="f-section-title">Device keys</h3>
        <p className="f-hint">
          Device keys can sign identity updates while the root key stays offline. Device secrets are stored inside this encrypted vault.
        </p>
        <label className="f-field">
          <span className="f-label">Confirm passphrase for device changes</span>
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
              <li key={d.pub} className="f-row">
                <span className="f-mono">{d.pub}</span>
                <button
                  type="button"
                  className="f-btn f-btn--danger"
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
          <p className="f-hint">Contract device grants: {identity.devices.length} · epoch {identity.deviceEpoch}</p>
        )}
      </section>
    </div>
  )
}
