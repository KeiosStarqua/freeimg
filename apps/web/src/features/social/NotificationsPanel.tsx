import { useEffect, useMemo, useState } from 'react'
import {
  ArrowsClockwise,
  Bell,
  ChatCircle,
  PaperPlaneTilt,
  Users,
  WarningCircle,
} from '@phosphor-icons/react'
import { EmptyState } from '../ui/components.tsx'
import { IdentityAvatar, IdentityName } from './components.tsx'
import { useSession } from './session.tsx'
import { readOwnNotifications, shortTime } from './store.ts'
import { friendlySocialError } from './transport.ts'
import type { NotificationRecord } from './types.ts'

type Filter = 'all' | 'comments' | 'follows' | 'messages'

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'comments', label: 'Comments' },
  { value: 'follows', label: 'Follows' },
  { value: 'messages', label: 'Messages' },
]

function notifTarget(target: string) {
  if (/^[0-9a-f]{64}$/.test(target)) return { href: '#/u/' + target, label: 'View profile' }
  if (/^[0-9a-f]{64}:[A-Za-z0-9_.:-]{1,64}$/.test(target)) {
    return { href: '#/p/' + target, label: 'View post' }
  }
  return null
}

const TYPE_COPY: Record<NotificationRecord['type'], string> = {
  comment: 'commented on your post',
  reply: 'replied to your comment',
  mention: 'mentioned you',
  follow: 'followed you',
  message: 'sent you a private message',
}

function NotificationIcon({ type }: { type: NotificationRecord['type'] }) {
  if (type === 'follow') return <Users size={18} aria-hidden="true" />
  if (type === 'message') return <PaperPlaneTilt size={18} aria-hidden="true" />
  return <ChatCircle size={18} aria-hidden="true" />
}

export function NotificationsPanel() {
  const session = useSession()
  const key = session.key
  const [items, setItems] = useState<NotificationRecord[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [tick, setTick] = useState(0)
  const [filter, setFilter] = useState<Filter>('all')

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

  const filtered = useMemo(() => {
    if (filter === 'all') return items
    if (filter === 'comments') return items.filter((i) => i.type === 'comment' || i.type === 'reply' || i.type === 'mention')
    if (filter === 'follows') return items.filter((i) => i.type === 'follow')
    return items.filter((i) => i.type === 'message')
  }, [items, filter])

  return (
    <section className="f-page" aria-labelledby="notif-title">
      <div className="f-page-head f-page-head--row">
        <div>
          <h1 id="notif-title" className="f-page-title">Notifications</h1>
          <p className="f-page-sub">
            Signed activity records in your inbox contract segments (last 6 months). Each sender signs
            their own record.
          </p>
        </div>
        {key && (
          <div className="f-page-actions">
            <button
              type="button"
              className="f-btn f-btn--secondary"
              onClick={() => setTick((n) => n + 1)}
              disabled={loading}
              aria-busy={loading || undefined}
            >
              <ArrowsClockwise size={18} aria-hidden="true" /> Refresh
            </button>
          </div>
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
        <div className="f-card f-list-skeleton" aria-hidden="true">
          {Array.from({ length: 4 }, (_, i) => (
            <div className="f-list-skeleton-row" key={i}>
              <span className="f-skeleton f-skeleton-avatar" />
              <div className="f-col" style={{ flex: 1 }}>
                <span className="f-skeleton f-skeleton-line f-skeleton-line--sm" style={{ width: '52%' }} />
                <span className="f-skeleton f-skeleton-line f-skeleton-line--sm" style={{ width: '24%' }} />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="f-alert f-alert--error" role="alert">
          <WarningCircle size={20} aria-hidden="true" />
          <div>
            <p>{error}</p>
            <button type="button" className="f-btn f-btn--secondary f-btn--sm" onClick={() => setTick((n) => n + 1)}>
              Try again
            </button>
          </div>
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Bell size={28} aria-hidden="true" />}
          title="No notifications yet"
          description="Comments, replies, mentions, follows and private messages sent to your identity appear here."
        />
      ) : (
        <>
          <div className="f-chip-row" role="group" aria-label="Filter notifications">
            {FILTERS.map((f) => {
              const count =
                f.value === 'all'
                  ? items.length
                  : items.filter((i) =>
                      f.value === 'comments'
                        ? i.type === 'comment' || i.type === 'reply' || i.type === 'mention'
                        : f.value === 'follows'
                          ? i.type === 'follow'
                          : i.type === 'message',
                    ).length
              return (
                <button
                  key={f.value}
                  type="button"
                  className="f-chip"
                  aria-pressed={filter === f.value}
                  onClick={() => setFilter(f.value)}
                >
                  {f.label} <span className="f-chip-count">{count}</span>
                </button>
              )
            })}
          </div>
          {filtered.length === 0 ? (
            <EmptyState
              icon={<Bell size={28} aria-hidden="true" />}
              title="No matching notifications"
              description="Try another filter to see the rest of your activity."
            />
          ) : (
            <ul className="f-list f-notif-list">
              {filtered.map((item) => {
                const target =
                  item.type === 'message'
                    ? { href: '#messages?to=' + item.senderId, label: 'Open messages' }
                    : notifTarget(item.targetId)
                return (
                  <li key={item.senderId + '/' + item.eventId} className="f-notif-row">
                    <span className={`f-notif-icon f-notif-icon--${item.type}`} aria-hidden="true">
                      <NotificationIcon type={item.type} />
                    </span>
                    <IdentityAvatar identityId={item.senderId} size={36} />
                    <div className="f-notif-body">
                      <p>
                        <IdentityName id={item.senderId} /> {TYPE_COPY[item.type]}
                      </p>
                      <p className="f-meta">
                        {shortTime(item.createdAt)}
                        {item.type === 'comment' || item.type === 'reply' || item.type === 'mention'
                          ? ` · ${item.targetId}`
                          : ''}
                      </p>
                    </div>
                    {target && (
                      <a className="f-btn f-btn--secondary f-btn--sm" href={target.href}>
                        {target.label}
                      </a>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}
    </section>
  )
}
