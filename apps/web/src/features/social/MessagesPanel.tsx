import { useEffect, useMemo, useState } from 'react'
import {
  ArrowsClockwise,
  ChatCircleDots,
  PaperPlaneTilt,
  Plus,
  WarningCircle,
} from '@phosphor-icons/react'
import { EmptyState, Toast } from '../ui/components.tsx'
import { IdentityAvatar, IdentityName, loadIdentityState } from './components.tsx'
import { useSession } from './session.tsx'
import {
  readOwnMessages,
  readOwnSentMessages,
  resolveHandleQuery,
  sendPrivateMessageBestEffort,
  shortTime,
} from './store.ts'
import { friendlySocialError } from './transport.ts'
import type { IdentityState, PrivateMessageRecord } from './types.ts'

type MessageEntry = { record: PrivateMessageRecord; plaintext: string; direction: 'in' | 'out' }

function useIdentityLabel(id: string) {
  const [state, setState] = useState<IdentityState | null>(null)
  useEffect(() => {
    let alive = true
    loadIdentityState(id).then((next) => {
      if (alive) setState(next)
    })
    return () => {
      alive = false
    }
  }, [id])
  return state
}

function ConversationName({ id }: { id: string }) {
  const state = useIdentityLabel(id)
  if (!state) return <span className="f-mono">{id.slice(0, 8)}…</span>
  return <span>{state.displayName || '@' + state.username}</span>
}

export function MessagesPanel({ initialRecipient = '' }: { initialRecipient?: string }) {
  const session = useSession()
  const key = session.key
  const [received, setReceived] = useState<{ record: PrivateMessageRecord; plaintext: string }[]>([])
  const [sent, setSent] = useState<{ record: PrivateMessageRecord; plaintext: string }[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [tick, setTick] = useState(0)
  const [recipient, setRecipient] = useState(initialRecipient)
  const [selected, setSelected] = useState<string | null>(null)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<{ message: string; tone: 'success' | 'error' } | null>(null)

  useEffect(() => {
    setRecipient(initialRecipient)
    setSelected(null)
  }, [initialRecipient])

  useEffect(() => {
    if (!key) {
      setReceived([])
      setSent([])
      return
    }
    let alive = true
    setLoading(true)
    setError('')
    setSent(readOwnSentMessages(key))
    readOwnMessages(key, key.publicKeyHex)
      .then((list) => {
        if (alive) setReceived(list)
      })
      .catch((e) => {
        if (alive) setError(friendlySocialError(e))
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [key, tick])

  const conversations = useMemo(() => {
    const map = new Map<string, MessageEntry[]>()
    for (const m of received) {
      const other = m.record.senderId === key?.publicKeyHex ? m.record.recipientId : m.record.senderId
      const list = map.get(other) ?? []
      list.push({ ...m, direction: m.record.senderId === key?.publicKeyHex ? 'out' : 'in' })
      map.set(other, list)
    }
    for (const m of sent) {
      const other = m.record.recipientId
      const list = map.get(other) ?? []
      if (!list.some((e) => e.record.messageId === m.record.messageId)) {
        list.push({ ...m, direction: 'out' })
      }
      map.set(other, list)
    }
    const out: { id: string; entries: MessageEntry[]; last: MessageEntry }[] = []
    for (const [id, entries] of map) {
      entries.sort((a, b) => a.record.createdAt - b.record.createdAt)
      out.push({ id, entries, last: entries[entries.length - 1] })
    }
    return out.sort((a, b) => b.last.record.createdAt - a.last.record.createdAt)
  }, [received, sent, key?.publicKeyHex])

  const selectedEntries = useMemo(
    () => (selected ? conversations.find((c) => c.id === selected)?.entries ?? [] : []),
    [selected, conversations],
  )

  async function send() {
    if (!key) return
    setBusy(true)
    setNotice(null)
    try {
      let target = (selected ?? recipient).trim()
      if (!/^[0-9a-f]{64}$/.test(target)) {
        const resolved = await resolveHandleQuery(target)
        if (!resolved) throw Error('Recipient must be a 64-hex identity ID or a resolvable @handle.')
        target = resolved.owner
      }
      if (!text.trim()) throw Error('Write a message first.')
      await sendPrivateMessageBestEffort(key, target, text)
      setText('')
      setRecipient('')
      setSelected(target)
      setSent(readOwnSentMessages(key))
      setTick((n) => n + 1)
      setNotice({ message: 'Encrypted message published to the recipient inbox.', tone: 'success' })
    } catch (e) {
      setNotice({ message: friendlySocialError(e), tone: 'error' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="f-page" aria-labelledby="messages-title">
      <div className="f-page-head f-page-head--row">
        <div>
          <h1 id="messages-title" className="f-page-title">Messages</h1>
          <p className="f-page-sub">
            Private inbox messages use forward-secret X25519 prekeys with legacy fallback, sealed with
            AES-256-GCM and decrypted locally by your identity key.
          </p>
        </div>
        {key && (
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
        )}
      </div>

      {!key ? (
        <EmptyState
          icon={<ChatCircleDots size={28} aria-hidden="true" />}
          title="Unlock an identity to read and send messages"
          description="Private messages are encrypted to the recipient identity public key."
          action={<a className="f-btn f-btn--primary" href="#settings">Open Settings</a>}
        />
      ) : (
        <div className="f-messages">
          <aside className="f-card f-msg-sidebar" aria-label="Conversations">
            <div className="f-msg-sidebar-head">
              <h2 className="f-section-title f-section-title--sm">Inbox</h2>
              <button
                type="button"
                className="f-btn f-btn--secondary f-btn--sm"
                onClick={() => {
                  setSelected(null)
                  setRecipient('')
                }}
              >
                <Plus size={16} aria-hidden="true" /> New
              </button>
            </div>
            {loading && conversations.length === 0 ? (
              <div className="f-col" aria-hidden="true">
                <span className="f-skeleton f-skeleton-line f-skeleton-line--sm" />
                <span className="f-skeleton f-skeleton-line f-skeleton-line--sm" />
                <span className="f-skeleton f-skeleton-line f-skeleton-line--sm" />
              </div>
            ) : conversations.length === 0 ? (
              <p className="f-hint">No conversations yet. Start a new message to a pubkey or @handle.</p>
            ) : (
              <ul className="f-conv-list">
                {conversations.map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      className={'f-conv' + (selected === c.id ? ' f-conv--active' : '')}
                      onClick={() => setSelected(c.id)}
                      aria-current={selected === c.id ? 'true' : undefined}
                    >
                      <IdentityAvatar identityId={c.id} size={36} link={false} />
                      <span className="f-conv-text">
                        <strong>
                          <ConversationName id={c.id} />
                        </strong>
                        <span className="f-meta">
                          {c.last.direction === 'out' ? 'You: ' : ''}
                          {c.last.plaintext.slice(0, 64)}
                        </span>
                      </span>
                      <span className="f-meta f-conv-time">{shortTime(c.last.record.createdAt)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </aside>

          <section className="f-card f-msg-main" aria-label="Conversation">
            {selected ? (
              <>
                <div className="f-msg-head">
                  <IdentityAvatar identityId={selected} size={40} link={false} />
                  <div className="f-msg-head-text">
                    <strong>
                      <IdentityName id={selected} link={false} />
                    </strong>
                    <a className="f-meta" href={'#/u/' + selected}>
                      View profile
                    </a>
                  </div>
                </div>
                {error && (
                  <div className="f-alert f-alert--error" role="alert">
                    <WarningCircle size={20} aria-hidden="true" />
                    <p>{error}</p>
                  </div>
                )}
                <div className="f-thread" role="log" aria-label="Messages">
                  {selectedEntries.length === 0 ? (
                    <p className="f-hint">No messages in this conversation yet.</p>
                  ) : (
                    selectedEntries.map((entry) => (
                      <div
                        key={entry.direction + entry.record.messageId}
                        className={'f-bubble-row f-bubble-row--' + entry.direction}
                      >
                        <div className={'f-bubble f-bubble--' + entry.direction}>
                          <p className="f-bubble-text">{entry.plaintext}</p>
                          <span className="f-bubble-meta">
                            {entry.direction === 'out' ? 'Sent' : 'Received'} ·{' '}
                            {shortTime(entry.record.createdAt)}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="f-msg-head">
                  <span className="f-msg-new-icon" aria-hidden="true">
                    <ChatCircleDots size={22} />
                  </span>
                  <div className="f-msg-head-text">
                    <strong>New message</strong>
                    <span className="f-meta">Encrypted to the recipient identity</span>
                  </div>
                </div>
                <label className="f-field">
                  <span className="f-label">Recipient identity ID or @handle</span>
                  <input
                    className="f-input"
                    placeholder="64-hex pubkey or @handle"
                    value={recipient}
                    onChange={(e) => setRecipient(e.target.value)}
                  />
                </label>
                {recipient && (
                  <div className="f-msg-recipient-preview">
                    {/^[0-9a-f]{64}$/.test(recipient.trim()) ? (
                      <>
                        <IdentityAvatar identityId={recipient.trim()} size={28} link={false} />
                        <IdentityName id={recipient.trim()} />
                      </>
                    ) : (
                      <span className="f-meta">Handle will be resolved when you send.</span>
                    )}
                  </div>
                )}
              </>
            )}

            {error && !selected && (
              <div className="f-alert f-alert--error" role="alert">
                <WarningCircle size={20} aria-hidden="true" />
                <p>{error}</p>
              </div>
            )}

            <form
              className="f-composer"
              onSubmit={(e) => {
                e.preventDefault()
                void send()
              }}
            >
              <label className="f-field">
                <span className="f-label">Message</span>
                <textarea
                  className="f-textarea f-textarea--composer"
                  placeholder={selected ? 'Write a reply…' : 'Write a message…'}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                />
              </label>
              <div className="f-composer-actions">
                <span className="f-hint">
                  Sent copies are kept locally in your encrypted outbox.
                </span>
                <button className="f-btn f-btn--primary" disabled={busy} aria-busy={busy || undefined}>
                  <PaperPlaneTilt size={16} aria-hidden="true" />{' '}
                  {busy ? 'Sending…' : 'Send encrypted message'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
      {notice && <Toast message={notice.message} tone={notice.tone} onDismiss={() => setNotice(null)} />}
    </section>
  )
}
