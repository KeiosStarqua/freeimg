import { useEffect, useState } from 'react'
import { ArrowsClockwise, Plus, ShieldWarning, X } from '@phosphor-icons/react'
import { EmptyState, IconButton, Toast } from '../ui/components.tsx'
import { useSession } from './session.tsx'
import {
  addModerator,
  loadModerators,
  moderationState,
  readModerationAll,
  removeModerator,
  shortTime,
} from './store.ts'
import { friendlySocialError, writeSocialClient } from './transport.ts'
import type { ModerationSummary } from '@freeimg/protocol'
import type { ModerationRecord } from './types.ts'

function targetLink(target: string): string | null {
  if (/^[0-9a-f]{64}:[A-Za-z0-9_.:-]{1,64}$/.test(target)) return '#/p/' + target
  return null
}

export function ModerationPanel() {
  const session = useSession()
  const key = session.key
  const [providers, setProviders] = useState(() => loadModerators())
  const [input, setInput] = useState('')
  const [summary, setSummary] = useState<ModerationSummary>({ labels: {}, reports: [], filters: [] })
  const [records, setRecords] = useState<ModerationRecord[]>([])
  const [loading, setLoading] = useState(false)
  const [tick, setTick] = useState(0)
  const [target, setTarget] = useState('')
  const [kind, setKind] = useState<'label' | 'filter'>('label')
  const [label, setLabel] = useState('')
  const [action, setAction] = useState<'hide' | 'warn' | 'blur'>('warn')
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<{ message: string; tone: 'success' | 'error' } | null>(null)

  useEffect(() => {
    let alive = true
    setLoading(true)
    readModerationAll(providers)
      .then((result) => {
        if (!alive) return
        setSummary(result.summary)
        setRecords(result.records)
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [providers.join(','), tick])

  function addProvider() {
    const id = input.trim()
    if (!/^[0-9a-f]{64}$/.test(id)) {
      setNotice({ message: 'Provider ID must be a 64-char lowercase hex public key.', tone: 'error' })
      return
    }
    addModerator(id)
    setProviders(loadModerators())
    setInput('')
    setNotice(null)
  }

  async function publishPolicy() {
    if (!key) return
    setBusy(true)
    setNotice(null)
    try {
      const lines = target.trim().split(/\s+/)
      if (!lines.length || lines.some((t) => !t))
        throw Error('Enter one or more target IDs (post refs or comment hashes).')
      for (const t of lines) {
        await writeSocialClient().putModerationRecord(key, key.publicKeyHex, {
          kind,
          targetId: t,
          label: label.trim().toLowerCase() || undefined,
          ...(kind === 'filter' ? { action } : {}),
          ...(reason.trim() ? { reason: reason.trim() } : {}),
        })
      }
      addModerator(key.publicKeyHex)
      setProviders(loadModerators())
      setTarget('')
      setLabel('')
      setReason('')
      setTick((n) => n + 1)
      setNotice({ message: 'Moderation record signed and published for your provider ID.', tone: 'success' })
    } catch (e) {
      setNotice({ message: friendlySocialError(e), tone: 'error' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="f-page" aria-labelledby="mod-title">
      <div className="f-page-head f-page-head--row">
        <div>
          <h1 id="mod-title" className="f-page-title">Moderation</h1>
          <p className="f-page-sub">
            Providers publish signed label/filter records. Reports can be filed by any identity; feeds
            hide records marked hide, spam or nsfw.
          </p>
        </div>
        <div className="f-page-actions">
          <button
            type="button"
            className="f-btn f-btn--secondary"
            onClick={() => setTick((n) => n + 1)}
            disabled={loading}
          >
            <ArrowsClockwise size={18} aria-hidden="true" /> Refresh
          </button>
        </div>
      </div>

      <div className="f-two-col">
        <section className="f-card" aria-labelledby="providers-title">
          <div className="f-card-head">
            <h2 id="providers-title" className="f-section-title">Providers you read</h2>
            <p className="f-hint">
              Feeds and galleries hide posts labelled hide, spam or nsfw by these providers. Moderation
              cannot erase immutable media copies.
            </p>
          </div>
          <div className="f-row">
            <input
              className="f-input"
              placeholder="Provider public key (64 hex)"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              aria-label="Moderation provider public key"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  addProvider()
                }
              }}
            />
            <button type="button" className="f-btn f-btn--primary" onClick={addProvider}>
              <Plus size={16} aria-hidden="true" /> Add provider
            </button>
            {key && (
              <button
                type="button"
                className="f-btn f-btn--secondary"
                onClick={() => {
                  addModerator(key.publicKeyHex)
                  setProviders(loadModerators())
                }}
              >
                Use my identity
              </button>
            )}
          </div>
          {providers.length === 0 ? (
            <p className="f-hint">No providers configured; moderation is not applied to feeds.</p>
          ) : (
            <ul className="f-list">
              {providers.map((p) => (
                <li key={p} className="f-key-row">
                  <span className="f-mono">{p}</span>
                  <IconButton
                    label="Remove provider"
                    onClick={() => {
                      removeModerator(p)
                      setProviders(loadModerators())
                    }}
                  >
                    <X size={16} aria-hidden="true" />
                  </IconButton>
                </li>
              ))}
            </ul>
          )}
          {loading && <p className="f-hint" role="status">Reading moderation contracts…</p>}
          {!loading && records.length > 0 && (
            <p className="f-meta">
              {records.length} records · {Object.keys(summary.labels).length} labelled targets ·{' '}
              {summary.reports.length} reports · {summary.filters.length} filters
            </p>
          )}
        </section>

        {key ? (
          <form
            className="f-card"
            aria-labelledby="policy-title"
            onSubmit={(e) => {
              e.preventDefault()
              void publishPolicy()
            }}
          >
            <div className="f-card-head">
              <h2 id="policy-title" className="f-section-title">Publish a policy record</h2>
              <p className="f-hint">
                Signs records as your identity provider. Labels apply to your provider contract; filters
                mark targets hide, warn or blur.
              </p>
            </div>
            <label className="f-field">
              <span className="f-label">Target IDs (whitespace separated)</span>
              <input
                className="f-input f-mono"
                placeholder="postRef or comment target hash"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
              />
            </label>
            <div className="f-field">
              <span className="f-label">Kind</span>
              <div className="f-segmented" role="group" aria-label="Moderation record kind">
                <button
                  type="button"
                  className="f-segment"
                  aria-pressed={kind === 'label'}
                  onClick={() => setKind('label')}
                >
                  Label
                </button>
                <button
                  type="button"
                  className="f-segment"
                  aria-pressed={kind === 'filter'}
                  onClick={() => setKind('filter')}
                >
                  Filter
                </button>
              </div>
            </div>
            <div className="f-grid-2">
              {kind === 'filter' ? (
                <label className="f-field">
                  <span className="f-label">Action</span>
                  <select
                    className="f-select"
                    value={action}
                    onChange={(e) => setAction(e.target.value as any)}
                  >
                    <option value="warn">warn</option>
                    <option value="blur">blur</option>
                    <option value="hide">hide</option>
                  </select>
                </label>
              ) : null}
              <label className="f-field">
                <span className="f-label">{kind === 'filter' ? 'Label (optional)' : 'Label'}</span>
                <input
                  className="f-input"
                  placeholder="nsfw, spam, hide"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                />
              </label>
            </div>
            <label className="f-field">
              <span className="f-label">Reason (optional)</span>
              <input className="f-input" value={reason} onChange={(e) => setReason(e.target.value)} />
            </label>
            <div className="f-actions">
              <button className="f-btn f-btn--primary" disabled={busy} aria-busy={busy || undefined}>
                Publish policy record
              </button>
            </div>
          </form>
        ) : (
          <section className="f-card">
            <div className="f-card-head">
              <h2 className="f-section-title">Publish a policy record</h2>
              <p className="f-hint">Unlock an identity to sign moderation records as a provider.</p>
            </div>
            <div className="f-actions">
              <a className="f-btn f-btn--primary" href="#settings">Open Settings</a>
            </div>
          </section>
        )}
      </div>

      <section className="f-card" aria-labelledby="records-title">
        <h2 id="records-title" className="f-section-title">Signed records</h2>
        {loading && records.length === 0 ? (
          <p className="f-hint" role="status">Reading moderation contracts…</p>
        ) : records.length === 0 ? (
          <EmptyState
            icon={<ShieldWarning size={28} aria-hidden="true" />}
            title="No moderation records from configured providers"
            description="Add a provider public key above to read their moderation contract."
          />
        ) : (
          <ul className="f-list">
            {records.slice(0, 80).map((r) => {
              const st = moderationState(summary, r.targetId)
              const href = targetLink(r.targetId)
              return (
                <li key={r.actorId + '/' + r.recordId} className="f-mod-record">
                  <div className="f-row">
                    <span className="f-chip-label">{r.kind}</span>
                    {r.label && <span className="f-chip-label f-chip-label--brand">{r.label}</span>}
                    {r.action && <span className="f-chip-label">{r.action}</span>}
                    <span className="f-meta">{shortTime(r.createdAt)}</span>
                  </div>
                  <p className="f-mono">
                    {href ? <a href={href}>{r.targetId}</a> : r.targetId}
                  </p>
                  {r.reason && <p className="f-hint">{r.reason}</p>}
                  {st.hidden && <p className="f-error-text">Target is hidden in feeds.</p>}
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {notice && <Toast message={notice.message} tone={notice.tone} onDismiss={() => setNotice(null)} />}
    </section>
  )
}
