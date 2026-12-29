import { useState } from 'react'
import { Folders, Plus } from '@phosphor-icons/react'
import { collectionRef } from '@fimgur/core'
import { randomId } from '@fimgur/protocol'
import { EmptyState, Toast } from '../ui/components.tsx'
import { useSession } from '../social/session.tsx'
import { loadOwnCollections, saveCollectionPlain } from '../social/store.ts'
import { friendlySocialError } from '../social/transport.ts'

export function AlbumsPanel() {
  const session = useSession()
  const key = session.key
  const [version, setVersion] = useState(0)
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
      setVersion((v) => v + 1)
      setNotice({ message: 'Collection published on the collection contract.', tone: 'success' })
    } catch (e) {
      setNotice({ message: friendlySocialError(e), tone: 'error' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="f-section f-section--plain" aria-labelledby="f-albums-title">
      <div className="f-page-head">
        <h2 id="f-albums-title" className="f-page-title">Collections</h2>
        <p className="f-page-sub">
          Public, unlisted or encrypted private lists of posts. Bookmarks are an encrypted private collection.
        </p>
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
          <form
            className="f-card"
            onSubmit={(e) => {
              e.preventDefault()
              void create()
            }}
          >
            <h3 className="f-section-title">New collection</h3>
            <div className="f-grid-2">
              <label className="f-field">
                <span className="f-label">Name</span>
                <input className="f-input" value={name} onChange={(e) => setName(e.target.value)} />
              </label>
              <label className="f-field">
                <span className="f-label">Visibility</span>
                <select className="f-select" value={visibility} onChange={(e) => setVisibility(e.target.value as any)}>
                  <option value="public">Public · listed on URL</option>
                  <option value="unlisted">Unlisted · link only</option>
                  <option value="private">Private · encrypted entries</option>
                </select>
              </label>
            </div>
            <label className="f-field">
              <span className="f-label">Description (optional)</span>
              <textarea className="f-textarea" value={description} onChange={(e) => setDescription(e.target.value)} />
            </label>
            <div className="f-actions">
              <button className="f-btn f-btn--primary" disabled={busy}>
                <Plus size={16} aria-hidden="true" /> Create collection
              </button>
            </div>
          </form>

          <div className="f-album-grid">
            {collections.map((c) => {
              const href = '#/c/' + collectionRef(key.publicKeyHex, c.id)
              return (
                <article className="f-media-card" key={c.id}>
                  <div className="f-media-caption">
                    <a className="f-media-title" href={href}>{c.name || c.id}</a>
                    <span className="f-meta">{c.visibility} · {c.id}</span>
                    <a className="f-btn f-btn--secondary" href={href}>Open collection</a>
                  </div>
                </article>
              )
            })}
          </div>
        </>
      )}
      {notice && <Toast message={notice.message} tone={notice.tone} onDismiss={() => setNotice(null)} />}
    </section>
  )
}
