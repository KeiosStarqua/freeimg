import { useEffect, useState } from 'react'

const HISTORY_KEY = 'fimgur.history.v1'

export type HistoryItem = {
  token: string
  name: string
  width: number | null
  height: number | null
  at: number
}

export function loadHistory(): HistoryItem[] {
  try {
    const raw = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]')
    return Array.isArray(raw) ? raw.filter((x) => x && typeof x.token === 'string').slice(0, 30) : []
  } catch {
    return []
  }
}

export function addHistory(item: HistoryItem) {
  const items = loadHistory().filter((x) => x.token !== item.token)
  items.unshift(item)
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(items.slice(0, 30)))
  } catch {}
}

export function HistoryPanel({ version }: { version: number }) {
  const [items, setItems] = useState<HistoryItem[]>([])
  useEffect(() => setItems(loadHistory()), [version])
  if (!items.length) return null
  return (
    <section className="card">
      <h2>Your uploads on this device</h2>
      <ul className="history">
        {items.map((item) => (
          <li key={item.token}>
            <a href={'#i=' + item.token}>{item.name || 'image'}</a>
            <span className="meta">
              {[item.width && item.height ? `${item.width}×${item.height}` : null, new Date(item.at).toLocaleString()]
                .filter(Boolean)
                .join(' · ')}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
