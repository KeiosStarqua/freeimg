import { useEffect, useState } from 'react'
import { ArrowsClockwise, ChatCircleDots, PaperPlaneTilt } from '@phosphor-icons/react'
import { EmptyState, Toast } from '../ui/components.tsx'
import { IdentityName } from './components.tsx'
import { useSession } from './session.tsx'
import { readOwnMessages, resolveHandleQuery, sendPrivateMessageBestEffort, shortTime } from './store.ts'
import { friendlySocialError } from './transport.ts'
import type { PrivateMessageRecord } from './types.ts'

export function MessagesPanel({ initialRecipient = '' }: { initialRecipient?: string }) {
  const session = useSession()
  const key = session.key
  const [items, setItems] = useState<{ record: PrivateMessageRecord; plaintext: string }[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [tick, setTick] = useState(0)
  const [recipient, setRecipient] = useState(initialRecipient)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<{ message: string; tone: 'success' | 'error' } | null>(null)

  useEffect(() => setRecipient(initialRecipient), [initialRecipient])

  useEffect(() => {
    if (!key) {
      setItems([])
      return
    }
    let alive = true
    setLoading(true)
    setError('')
    readOwnMessages(key, key.publicKeyHex)
      .then((list) => {
        if (alive) setItems(list)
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

  async function send() {
    if (!key) return
    setBusy(true)
    setNotice(null)
    try {
      let target = recipient.trim()
      if (!/^[0-9a-f]{64}$/.test(target)) {
        const resolved = await resolveHandleQuery(target)
        if (!resolved) throw Error('Recipient must be a 64-hex identity ID or a resolvable @handle.')
        target = resolved.owner
      }
      if (!text.trim()) throw Error('Write a message first.')
      await sendPrivateMessageBestEffort(key, target, text)
      setText('')
      setTick((n) => n + 1)
      setNotice({ message: 'Encrypted message published to the recipient inbox.', tone: 'success' })
    } catch (e) {
      setNotice({ message: friendlySocialError(e), tone: 'error' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="f-explore" aria-labelledby="messages-title">
      <div className="f-explore-head">
        <div className="f-page-head">
          <h1 id="messages-title" className="f-page-title">Messages</h1>
          <p className="f-page-sub">
            Private inbox messages are encrypted with static ECDH (Ed25519→X25519) + AES-256-GCM and decrypted locally by your identity key.
          </p>
        </div>
        {key && (
          <button type="button" className="f-btn f-btn--secondary" onClick={() => setTick((n) => n + 1)} disabled={loading}>
            <ArrowsClockwise size={18} aria-hidden="true" /> Refresh
          </button>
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
        <>
          <form
            className="f-card"
            onSubmit={(e) => {
              e.preventDefault()
              void send()
            }}
          >
            <h2 className="f-section-title">New message</h2>
            <label className="f-field">
              <span className="f-label">Recipient identity ID or @handle</span>
              <input
                className="f-input"
                placeholder="64-hex pubkey or @handle"
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
              />
            </label>
            <label className="f-field">
              <span className="f-label">Message</span>
              <textarea className="f-textarea" value={text} onChange={(e) => setText(e.target.value)} />
            </label>
            <div className="f-actions">
              <button className="f-btn f-btn--primary" disabled={busy}>
                <PaperPlaneTilt size={16} aria-hidden="true" /> Send encrypted message
              </button>
            </div>
          </form>

          {loading ? (
            <p className="f-hint" role="status">Reading private inbox contracts…</p>
          ) : error ? (
            <p className="f-error-text">{error}</p>
          ) : items.length === 0 ? (
            <EmptyState
              icon={<ChatCircleDots size={28} aria-hidden="true" />}
              title="Your inbox is empty"
              description="Messages sent to your identity in the last 6 monthly segments appear here."
            />
          ) : (
            <ul className="f-list">
              {items.map(({ record, plaintext }) => (
                <li key={record.senderId + '/' + record.messageId} className="f-card">
                  <div className="f-row">
                    <IdentityName id={record.senderId} />
                    <span className="f-meta">{shortTime(record.createdAt)}</span>
                  </div>
                  <p className="f-post-desc">{plaintext}</p>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      {notice && <Toast message={notice.message} tone={notice.tone} onDismiss={() => setNotice(null)} />}
    </section>
  )
}
