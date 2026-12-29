import { useEffect, useState } from 'react'
import { ShieldWarning, Plus, X } from '@phosphor-icons/react'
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
import { friendlySocialError, socialClient } from './transport.ts'
import type { ModerationSummary } from '@fimgur/protocol'
import type { ModerationRecord } from './types.ts'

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
  }

  async function publishPolicy() {
    if (!key) return
    setBusy(true)
    setNotice(null)
    try {
      const lines = target.trim().split(/\s+/)
      if (!lines.length || lines.some((t) => !t)) throw Error('Enter one or more target IDs (post refs or comment hashes).')
      for (const t of lines) {
        await socialClient().putModerationRecord(key, key.publicKeyHex, {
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
    <section className="f-explore" aria-labelledby="mod-title">
      <div className="f-page-head">
        <h1 id="mod-title" className="f-page-title">Moderation</h1>
        <p className="f-page-sub">
          Providers publish signed label/filter records. Reports can be filed by any identity; feeds hide records marked hide, spam or nsfw.
        </p>
      </div>

      <section className="f-card">
        <h2 className="f-section-title">Providers you read</h2>
        <div className="f-row">
          <input
            className="f-input"
            style={{ maxWidth: '32rem' }}
            placeholder="Provider public key (64 hex)"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            aria-label="Moderation provider public key"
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
              Add my identity as provider
            </button>
          )}
        </div>
        {providers.length === 0 ? (
          <p className="f-hint">No providers configured; moderation is not applied to feeds.</p>
        ) : (
          <ul className="f-list">
            {providers.map((p) => (
              <li key={p} className="f-row">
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
        {loading && <p className="f-hint">Reading moderation contracts…</p>}
        {!loading && records.length > 0 && (
          <p className="f-meta">
            {records.length} records · {Object.keys(summary.labels).length} labelled targets · {summary.reports.length} reports · {summary.filters.length} filters
          </p>
        )}
      </section>

      <section className="f-card">
        <h2 className="f-section-title">Signed records</h2>
        {records.length === 0 ? (
          <EmptyState
            icon={<ShieldWarning size={28} aria-hidden="true" />}
            title="No moderation records from configured providers"
            description="Add a provider public key above to read their moderation contract."
          />
        ) : (
          <ul className="f-list">
            {records.slice(0, 80).map((r) => {
              const st = moderationState(summary, r.targetId)
              return (
                <li key={r.actorId + '/' + r.recordId} className="f-card">
                  <div className="f-row">
                    <span className="f-chip">{r.kind}</span>
                    {r.label && <span className="f-chip">{r.label}</span>}
                    {r.action && <span className="f-chip">{r.action}</span>}
                    <span className="f-meta">{shortTime(r.createdAt)}</span>
                    <span className="f-mono">{r.targetId}</span>
                  </div>
                  {r.reason && <p className="f-hint">{r.reason}</p>}
                  {st.hidden && <p className="f-error-text">Target is hidden in feeds.</p>}
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {key && (
        <form
          className="f-card"
          onSubmit={(e) => {
            e.preventDefault()
            void publishPolicy()
          }}
        >
          <h2 className="f-section-title">Publish as provider {key.publicKeyHex.slice(0, 12)}…</h2>
          <label className="f-field">
            <span className="f-label">Target IDs (whitespace separated post refs or comment target hashes)</span>
            <input className="f-input f-mono" value={target} onChange={(e) => setTarget(e.target.value)} />
          </label>
          <div className="f-grid-2">
            <label className="f-field">
              <span className="f-label">Kind</span>
              <select className="f-select" value={kind} onChange={(e) => setKind(e.target.value as any)}>
                <option value="label">Label</option>
                <option value="filter">Filter</option>
              </select>
            </label>
            <label className="f-field">
              <span className="f-label">{kind === 'filter' ? 'Action' : 'Label (e.g. nsfw, spam, hide)'}</span>
              {kind === 'filter' ? (
                <select className="f-select" value={action} onChange={(e) => setAction(e.target.value as any)}>
                  <option value="warn">warn</option>
                  <option value="blur">blur</option>
                  <option value="hide">hide</option>
                </select>
              ) : (
                <input
                  className="f-input"
                  placeholder="nsfw"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                />
              )}
            </label>
          </div>
          {kind === 'filter' && (
            <label className="f-field">
              <span className="f-label">Label (optional)</span>
              <input className="f-input" value={label} onChange={(e) => setLabel(e.target.value)} />
            </label>
          )}
          <label className="f-field">
            <span className="f-label">Reason (optional)</span>
            <input className="f-input" value={reason} onChange={(e) => setReason(e.target.value)} />
          </label>
          <div className="f-actions">
            <button className="f-btn f-btn--primary" disabled={busy}>
              Publish policy record
            </button>
          </div>
        </form>
      )}
      {notice && <Toast message={notice.message} tone={notice.tone} onDismiss={() => setNotice(null)} />}
    </section>
  )
}
