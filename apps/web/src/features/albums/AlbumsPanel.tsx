import { useState } from 'react'
import { Folders, LockKey, Plus, Globe, EyeSlash } from '@phosphor-icons/react'
import { collectionRef } from '@freeimg/core'
import { randomId } from '@freeimg/protocol'
import { EmptyState, Toast } from '../ui/components.tsx'
import { useSession } from '../social/session.tsx'
import { loadOwnCollections, saveCollectionPlain } from '../social/store.ts'
import { friendlySocialError } from '../social/transport.ts'

export function AlbumsPanel() {
  const session = useSession()
  const key = session.key
  const [version, setVersion] = useState(0)
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [visibility, setVisibility] = useState<'public' | 'unlisted' | 'private'>('public')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<{ message: string; tone: 'success' | 'error' } | null>(null)
  const collections = key ? loadOwnCollections(key.publicKeyHex) : []
  void version

  async function create() {
    if (!key) return
    const clean = name.trim()
    if (!clean) {
      setNotice({ message: 'Give the collection a name.', tone: 'error' })
      return
    }
    setBusy(true)
    try {
      const id = 'c-' + randomId(8)
      await saveCollectionPlain(key, id, {
        name: clean,
        description: description.trim() || undefined,
        visibility,
        entries: [],
      })
      setName('')
      setDescription('')
      setVisibility('public')
      setCreating(false)
      setVersion((v) => v + 1)
      setNotice({ message: 'Collection published. Add posts from any post page.', tone: 'success' })
      location.hash = '#/c/' + collectionRef(key.publicKeyHex, id)
    } catch (e) {
      setNotice({ message: friendlySocialError(e), tone: 'error' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="f-page" aria-labelledby="f-albums-title">
      <div className="f-page-head f-page-head--row">
        <div>
          <h1 id="f-albums-title" className="f-page-title">Collections</h1>
          <p className="f-page-sub">
            Public, unlisted or encrypted private lists of posts. Bookmarks are an encrypted private
            collection.
          </p>
        </div>
        {key && (
          <div className="f-page-actions">
            <button
              type="button"
              className="f-btn f-btn--primary"
              onClick={() => setCreating((v) => !v)}
              aria-expanded={creating}
            >
              <Plus size={16} aria-hidden="true" /> {creating ? 'Close' : 'New collection'}
            </button>
          </div>
        )}
      </div>

      {!key ? (
        <EmptyState
          icon={<Folders size={28} aria-hidden="true" />}
          title="Unlock an identity to manage collections"
          description="Collections are signed by your identity key; private collections are decrypted with the owner key."
          action={<a className="f-btn f-btn--primary" href="#settings">Open Settings</a>}
        />
      ) : (
        <>
          {creating && (
            <form
              className="f-card"
              aria-label="New collection"
              onSubmit={(e) => {
                e.preventDefault()
                void create()
              }}
            >
              <div className="f-card-head">
                <h2 className="f-section-title">New collection</h2>
              </div>
              <div className="f-grid-2">
                <label className="f-field">
                  <span className="f-label">Name</span>
                  <input className="f-input" value={name} onChange={(e) => setName(e.target.value)} />
                </label>
                <label className="f-field">
                  <span className="f-label">Description (optional)</span>
                  <input
                    className="f-input"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </label>
              </div>
              <fieldset className="f-field f-fieldset">
                <legend className="f-label">Visibility</legend>
                <div className="f-choice-grid f-choice-grid--three">
                  <label className={'f-choice' + (visibility === 'public' ? ' f-choice--selected' : '')}>
                    <input
                      type="radio"
                      name="collection-visibility"
                      checked={visibility === 'public'}
                      onChange={() => setVisibility('public')}
                    />
                    <span>
                      <strong>Public</strong>
                      <span className="f-choice-desc">Listed on its URL</span>
                    </span>
                  </label>
                  <label className={'f-choice' + (visibility === 'unlisted' ? ' f-choice--selected' : '')}>
                    <input
                      type="radio"
                      name="collection-visibility"
                      checked={visibility === 'unlisted'}
                      onChange={() => setVisibility('unlisted')}
                    />
                    <span>
                      <strong>Unlisted</strong>
                      <span className="f-choice-desc">Link only</span>
                    </span>
                  </label>
                  <label className={'f-choice' + (visibility === 'private' ? ' f-choice--selected' : '')}>
                    <input
                      type="radio"
                      name="collection-visibility"
                      checked={visibility === 'private'}
                      onChange={() => setVisibility('private')}
                    />
                    <span>
                      <strong>Private</strong>
                      <span className="f-choice-desc">Encrypted entries</span>
                    </span>
                  </label>
                </div>
              </fieldset>
              <div className="f-actions">
                <button className="f-btn f-btn--primary" disabled={busy} aria-busy={busy || undefined}>
                  <Plus size={16} aria-hidden="true" /> Create collection
                </button>
              </div>
            </form>
          )}

          {collections.length === 0 ? (
            <EmptyState
              icon={<Folders size={28} aria-hidden="true" />}
              title="No collections yet"
              description="Create a collection to group posts, or bookmark posts into your encrypted private collection."
              action={
                <button type="button" className="f-btn f-btn--primary" onClick={() => setCreating(true)}>
                  New collection
                </button>
              }
            />
          ) : (
            <div className="f-album-grid">
              {collections.map((c) => {
                const href = '#/c/' + collectionRef(key.publicKeyHex, c.id)
                const Icon = c.visibility === 'private' ? LockKey : c.visibility === 'unlisted' ? EyeSlash : Globe
                return (
                  <article className="f-album-card" key={c.id}>
                    <a className="f-album-card-main" href={href}>
                      <span className="f-album-icon" aria-hidden="true">
                        <Icon size={22} />
                      </span>
                      <span className="f-album-text">
                        <strong>{c.name || c.id}</strong>
                        <span className="f-meta">
                          {c.visibility}
                          {c.description ? ` · ${c.description}` : ''}
                        </span>
                      </span>
                    </a>
                    <div className="f-album-card-foot">
                      <span className="f-meta f-mono">{c.id}</span>
                      <a className="f-btn f-btn--secondary f-btn--sm" href={href}>
                        Open
                      </a>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </>
      )}
      {notice && <Toast message={notice.message} tone={notice.tone} onDismiss={() => setNotice(null)} />}
    </section>
  )
}
