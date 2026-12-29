import { useEffect, useState } from 'react'
import { ArrowsClockwise, Bell } from '@phosphor-icons/react'
import { EmptyState } from '../ui/components.tsx'
import { IdentityName } from './components.tsx'
import { useSession } from './session.tsx'
import { readOwnNotifications, shortTime } from './store.ts'
import { friendlySocialError } from './transport.ts'
import type { NotificationRecord } from './types.ts'

function targetHref(target: string) {
  if (/^[0-9a-f]{64}$/.test(target)) return '#/u/' + target
  if (target.length > 66 && /^[0-9a-f]{64}:/.test(target)) return '#/p/' + target
  return null
}

export function NotificationsPanel() {
  const session = useSession()
  const key = session.key
  const [items, setItems] = useState<NotificationRecord[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [tick, setTick] = useState(0)

  useEffect(() => {
    if (!key) {
      setItems([])
      return
    }
    let alive = true
    setLoading(true)
    setError('')
    readOwnNotifications(key.publicKeyHex)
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

  return (
    <section className="f-explore" aria-labelledby="notif-title">
      <div className="f-explore-head">
        <div className="f-page-head">
          <h1 id="notif-title" className="f-page-title">Notifications</h1>
          <p className="f-page-sub">
            Signed notification records in your inbox contract segments (last 6 months). Each sender signs their own record.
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
          icon={<Bell size={28} aria-hidden="true" />}
          title="Unlock an identity to read notifications"
          description="Notification inbox contracts are scoped to your identity public key."
          action={<a className="f-btn f-btn--primary" href="#settings">Open Settings</a>}
        />
      ) : loading ? (
        <p className="f-hint" role="status">Reading notification contracts…</p>
      ) : error ? (
        <p className="f-error-text">{error}</p>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Bell size={28} aria-hidden="true" />}
          title="No notifications yet"
          description="Comments, replies, mentions, follows and private messages sent to your identity appear here."
        />
      ) : (
        <ul className="f-list">
          {items.map((item) => {
            const href = targetHref(item.targetId)
            return (
              <li key={item.senderId + '/' + item.eventId} className="f-card f-row">
                <span className="f-chip">{item.type}</span>
                <IdentityName id={item.senderId} />
                <span className="f-meta">{shortTime(item.createdAt)}</span>
                {href ? <a href={href}>Open target</a> : <span className="f-mono">{item.targetId}</span>}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
