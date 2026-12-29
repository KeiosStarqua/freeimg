import { useEffect, useState } from 'react'
import { UploadPanel } from '../features/upload/UploadPanel.tsx'
import { ViewerPanel } from '../features/viewer/ViewerPanel.tsx'
import { HistoryPanel, addHistory } from '../features/history/HistoryPanel.tsx'

function hashToken() {
  const m = location.hash.match(/^#i=(.+)$/)
  return m ? m[1] : ''
}

export function FimgurApp() {
  const [token, setToken] = useState('')
  const [historyVersion, setHistoryVersion] = useState(0)

  useEffect(() => {
    setToken(hashToken())
    const onChange = () => setToken(hashToken())
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  return (
    <main className="fimgur">
      <header>
        <h1>Fimgur</h1>
        <p className="sub">Images on Freenet, stored as immutable FreeMedia objects.</p>
      </header>
      <UploadPanel
        onUploaded={(r) => {
          addHistory({ token: r.token, name: r.name, width: r.width, height: r.height, at: Date.now() })
          setHistoryVersion((v) => v + 1)
        }}
      />
      {token && <ViewerPanel token={token} />}
      <HistoryPanel version={historyVersion} />
    </main>
  )
}
