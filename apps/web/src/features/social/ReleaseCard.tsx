import { useState } from 'react'
import { SOCIAL_WASM_CODE_HASH_HEX, resolveReleaseTarget } from '@freeimg/protocol'
import { Toast } from '../ui/components.tsx'
import { useSession } from './session.tsx'
import { friendlySocialError, withFreshSocial, writeSocialClient } from './transport.ts'
import type { ReleaseState } from './types.ts'

export function ReleaseCard() {
  const session = useSession()
  const [protocol, setProtocol] = useState('fimgur.social.v1')
  const [authority, setAuthority] = useState(session.identity?.publicKey ?? '')
  const [state, setState] = useState<ReleaseState | null>(null)
  const [fromVersion, setFromVersion] = useState('1')
  const [currentVersion, setCurrentVersion] = useState('1')
  const [wasmHash, setWasmHash] = useState(SOCIAL_WASM_CODE_HASH_HEX)
  const [migrations, setMigrations] = useState('[]')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<{ message: string; tone: 'success' | 'error' } | null>(null)

  async function load() {
    setBusy(true)
    setNotice(null)
    try {
      const next = await withFreshSocial(
        (social) => social.readRelease(protocol.trim(), authority.trim()),
        3000,
      )
      setState(next ? (next as unknown as ReleaseState) : null)
      if (!next) setNotice({ message: 'No release state exists for this protocol and authority.', tone: 'error' })
      else setNotice({ message: 'Release registry state loaded.', tone: 'success' })
    } catch (e) {
      setNotice({ message: friendlySocialError(e), tone: 'error' })
    } finally {
      setBusy(false)
    }
  }

  async function publish() {
    const key = session.key
    if (!key) {
      setNotice({ message: 'Unlock an identity to sign a release record.', tone: 'error' })
      return
    }
    if (authority.trim() !== key.publicKeyHex) {
      setNotice({ message: 'Authority must equal your unlocked identity public key.', tone: 'error' })
      return
    }
    setBusy(true)
    setNotice(null)
    try {
      const parsed = JSON.parse(migrations || '[]')
      if (!Array.isArray(parsed)) throw Error('Migrations must be a JSON array.')
      const prev = await withFreshSocial(
        (social) => social.readRelease(protocol.trim(), authority.trim()),
        3000,
      )
      const prevState = prev as unknown as ReleaseState | null
      const result = await writeSocialClient().publishRelease(key, protocol.trim(), {
        currentVersion: Number(currentVersion),
        wasmHash: wasmHash.trim(),
        migrations: parsed,
        revision: (prevState?.revision ?? 0) + 1,
      })
      setState(result.state as unknown as ReleaseState)
      setNotice({ message: 'Release registry state published.', tone: 'success' })
    } catch (e) {
      setNotice({ message: friendlySocialError(e), tone: 'error' })
    } finally {
      setBusy(false)
    }
  }

  const target = state ? resolveReleaseTarget(state as unknown as Record<string, unknown>, Number(fromVersion)) : null

  return (
    <details className="f-card f-settings-disclosure" id="settings-release">
      <summary className="f-settings-disclosure-summary">
        <span className="f-settings-disclosure-line">
          <span className="f-section-title" id="release-title">Release registry</span>
          <span className="f-hint">Signed release documents for protocol upgrades.</span>
        </span>
      </summary>
      <div className="f-col f-settings-disclosure-body">
        <p className="f-hint">
          Signed release documents map protocol versions to WASM hashes and migrations. Current social contract code hash: <span className="f-mono">{SOCIAL_WASM_CODE_HASH_HEX}</span>
        </p>
      <div className="f-grid-2">
        <label className="f-field">
          <span className="f-label">Protocol</span>
          <input className="f-input" value={protocol} onChange={(e) => setProtocol(e.target.value)} />
        </label>
        <label className="f-field">
          <span className="f-label">Authority public key</span>
          <input className="f-input f-mono" value={authority} onChange={(e) => setAuthority(e.target.value)} />
        </label>
      </div>
      <div className="f-actions">
        <button type="button" className="f-btn f-btn--secondary" disabled={busy || !authority.trim()} onClick={() => void load()}>
          Load release
        </button>
      </div>
      {state && (
        <div className="f-col">
          <p className="f-meta">currentVersion {state.currentVersion} · revision {state.revision} · wasmHash <span className="f-mono">{state.wasmHash}</span></p>
          <div className="f-row">
            <label className="f-field">
              <span className="f-label">Resolve from version</span>
              <input className="f-input" style={{ maxWidth: '8rem' }} value={fromVersion} onChange={(e) => setFromVersion(e.target.value)} />
            </label>
            <p className="f-meta">
              {target ? `→ v${target.version} · ${target.wasmHash}` : 'No migration path for this version.'}
            </p>
          </div>
        </div>
      )}
      <details className="f-details">
        <summary>Publish / update a release state</summary>
        <div className="f-col" style={{ padding: 'var(--f-space-4)' }}>
          <div className="f-grid-2">
            <label className="f-field">
              <span className="f-label">currentVersion</span>
              <input className="f-input" value={currentVersion} onChange={(e) => setCurrentVersion(e.target.value)} />
            </label>
            <label className="f-field">
              <span className="f-label">wasmHash</span>
              <input className="f-input f-mono" value={wasmHash} onChange={(e) => setWasmHash(e.target.value)} />
            </label>
          </div>
          <label className="f-field">
            <span className="f-label">Migrations JSON array [{'{'}"from,to,wasmHash"{'}'}]</span>
            <textarea className="f-textarea f-mono" value={migrations} onChange={(e) => setMigrations(e.target.value)} />
          </label>
          <div className="f-actions">
            <button type="button" className="f-btn f-btn--primary" disabled={busy || !session.key} onClick={() => void publish()}>
              Publish release
            </button>
          </div>
        </div>
      </details>
      {notice && <Toast message={notice.message} tone={notice.tone} onDismiss={() => setNotice(null)} />}
      </div>
    </details>
  )
}
