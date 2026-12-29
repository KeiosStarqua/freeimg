import { useState } from 'react'
import { Plus, X } from '@phosphor-icons/react'
import { CopyButton, IconButton } from '../ui/components.tsx'
import { addPublisher, loadPublishers, removePublisher } from './store.ts'

export function PublishersCard() {
  const [publishers, setPublishers] = useState(() => loadPublishers())
  const [input, setInput] = useState('')
  const [error, setError] = useState('')

  function add() {
    const id = input.trim()
    if (!/^[0-9a-f]{64}$/.test(id)) {
      setError('Publisher ID must be a 64-char lowercase hex public key.')
      return
    }
    setError('')
    addPublisher(id)
    setPublishers(loadPublishers())
    setInput('')
  }

  return (
    <section className="f-card" aria-labelledby="publishers-title">
      <div className="f-card-head">
        <h2 id="publishers-title" className="f-section-title">Discovery publishers</h2>
        <p className="f-hint">
          Explore, Trending, Top, Tags and Search aggregate signed discovery-index states from your own
          identity, identities you follow, and any extra publisher or indexer keys added here.
        </p>
      </div>
      <div className="f-row">
        <input
          className="f-input f-mono"
          style={{ flex: '1 1 16rem' }}
          placeholder="Publisher public key (64 hex)"
          aria-label="Discovery publisher public key"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              add()
            }
          }}
        />
        <button type="button" className="f-btn f-btn--primary" onClick={add}>
          <Plus size={16} aria-hidden="true" /> Add publisher
        </button>
      </div>
      {error && (
        <p className="f-error-text" role="alert">
          {error}
        </p>
      )}
      {publishers.length > 0 && (
        <ul className="f-list">
          {publishers.map((p) => (
            <li key={p} className="f-key-row">
              <span className="f-mono">{p}</span>
              <CopyButton value={p} label="Copy" copiedLabel="Copied" />
              <IconButton
                label="Remove publisher"
                onClick={() => {
                  removePublisher(p)
                  setPublishers(loadPublishers())
                }}
              >
                <X size={16} aria-hidden="true" />
              </IconButton>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
