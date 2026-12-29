import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { postRef, socialMediaContext, uploadPublicImage } from '@fimgur/core'
import { uploadClient } from '../media/client.ts'
import { prepareBrowserImage } from '../media/image.ts'
import { useSession } from '../social/session.tsx'
import { publishSocialPost } from '../social/store.ts'
import { friendlySocialError } from '../social/transport.ts'
import {
  describeShareError,
  formatBytes,
  formatDuration,
  statusFromError,
  statusLabel,
  type NetworkEvidence,
  type NetworkPhase,
} from '../network/status.ts'

export type UploadResult = {
  token: string
  link: string
  previewUrl: string
  name: string
  width: number
  height: number
  postId?: string
  authorId?: string
  elapsedMs: number
}

export type UploadRunState = 'pending' | 'running' | 'done' | 'failed'

export type UploadOptions = {
  title: string
  description: string
  tagsText: string
  visibility: 'public' | 'unlisted'
  contentWarning: string
}

export type UploadQueueItem = {
  id: string
  file: File
  thumbUrl: string
  runState: UploadRunState
  evidence: NetworkEvidence
  progress: { doneBytes: number; totalBytes: number } | null
  error: string
  result: UploadResult | null
  options: UploadOptions
}

export type UploadNotice = { message: string; tone: 'success' | 'error' | 'info' }
export type UploadShare = { result: UploadResult; evidence: NetworkEvidence }

export const ACCEPT = 'image/png,image/jpeg,image/webp,image/gif'
export const MAX_BYTES = 20 * 1024 * 1024
export const SUPPORTED = /^image\/(png|jpeg|webp|gif)$/

function evidenceFor(phase: NetworkPhase, detail?: string, extra?: Partial<NetworkEvidence>): NetworkEvidence {
  return { phase, ...(detail ? { detail } : {}), ...extra }
}

let nextId = 0

type UploadContextValue = {
  items: UploadQueueItem[]
  busy: boolean
  status: string
  notice: UploadNotice | null
  share: UploadShare | null
  addFiles(files: File[], options: UploadOptions): void
  removeItem(id: string): void
  retryItem(id: string): void
  showShare(result: UploadResult, evidence: NetworkEvidence): void
  setNotice(notice: UploadNotice | null): void
}

const UploadContext = createContext<UploadContextValue | null>(null)

export function UploadProvider({
  children,
  onUploaded,
}: {
  children: ReactNode
  onUploaded?: (result: UploadResult) => void
}) {
  const session = useSession()
  const [items, setItems] = useState<UploadQueueItem[]>([])
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const [notice, setNotice] = useState<UploadNotice | null>(null)
  const [share, setShare] = useState<UploadShare | null>(null)
  const itemsRef = useRef<UploadQueueItem[]>([])
  const busyRef = useRef(false)
  const keyRef = useRef(session.key)
  const onUploadedRef = useRef(onUploaded)
  keyRef.current = session.key
  onUploadedRef.current = onUploaded

  const commit = useCallback((next: UploadQueueItem[]) => {
    itemsRef.current = next
    setItems(next)
  }, [])

  const patch = useCallback((id: string, changes: Partial<UploadQueueItem>) => {
    commit(itemsRef.current.map((item) => (item.id === id ? { ...item, ...changes } : item)))
  }, [commit])

  useEffect(
    () => () => {
      for (const item of itemsRef.current) {
        URL.revokeObjectURL(item.thumbUrl)
        if (item.result) URL.revokeObjectURL(item.result.previewUrl)
      }
    },
    [],
  )

  const processOne = useCallback(
    async (id: string) => {
      const item = itemsRef.current.find((x) => x.id === id)
      if (!item) return
      const options = item.options
      const startedAt = performance.now()
      let verifiedBytes: number | undefined
      patch(id, {
        runState: 'running',
        evidence: evidenceFor('local', 'Preparing image locally · EXIF/GPS stripped'),
        progress: null,
        error: '',
      })
      setStatus(`${statusLabel('local')} · ${item.file.name}`)
      try {
        const image = await prepareBrowserImage(item.file)
        patch(id, { evidence: evidenceFor('publishing'), progress: null })
        setStatus(`${statusLabel('publishing')} · ${image.name}`)
        const key = keyRef.current
        if (!key) throw Error('Unlock or create an identity before publishing a post.')
        const out = await uploadPublicImage(uploadClient(), image, {
          context: socialMediaContext(key.publicKeyHex),
          onProgress: (e: any) => {
            const phase = String(e?.phase || '')
            const done = Number(e?.doneBytes)
            const total = Number(e?.totalBytes)
            const measured =
              Number.isFinite(done) && Number.isFinite(total) && total > 0
                ? { doneBytes: done, totalBytes: total }
                : null
            if (phase === 'SHARDS_PUT') {
              if (measured) verifiedBytes = measured.totalBytes
              patch(id, { evidence: evidenceFor('publishing'), progress: measured })
              setStatus(`${statusLabel('publishing')} · ${image.name}`)
            } else if (phase === 'VERIFYING' || phase === 'COMMIT_PENDING' || phase === 'COMMITTED') {
              patch(id, {
                evidence: evidenceFor('acknowledged'),
                progress: null,
              })
              setStatus(`${statusLabel('acknowledged')} · ${image.name}`)
            }
          },
        })
        const postTitle = options.title.trim() || image.name.replace(/\.webp$/i, '') || 'Untitled'
        const tags = [...new Set(options.tagsText.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean))]
        patch(id, { evidence: evidenceFor('acknowledged', 'Publishing signed post contract'), progress: null })
        setStatus(`Publishing post · ${postTitle}`)
        const published = await publishSocialPost(key, {
          title: postTitle,
          description: options.description.trim(),
          tags,
          items: [
            {
              reference: out.reference,
              kind: 'image',
              width: image.width,
              height: image.height,
              altText: postTitle,
            },
          ],
          visibility: options.visibility,
          ...(options.contentWarning.trim() ? { contentWarning: options.contentWarning.trim() } : {}),
        })
        const evidence = evidenceFor('verified', 'Client fetched and verified the expected content', {
          ...(verifiedBytes !== undefined ? { verifiedBytes } : {}),
          checkedAt: Date.now(),
        })
        const elapsedMs = Math.round(performance.now() - startedAt)
        const result: UploadResult = {
          elapsedMs,
          token: out.shareToken,
          link: location.href.split('#')[0] + '#/p/' + postRef(key.publicKeyHex, published.postId),
          previewUrl: URL.createObjectURL(new Blob([image.bytes], { type: image.mime })),
          name: image.name,
          width: image.width,
          height: image.height,
          postId: published.postId,
          authorId: key.publicKeyHex,
        }
        patch(id, {
          runState: 'done',
          evidence,
          progress: null,
          result,
        })
        setShare({ result, evidence })
        onUploadedRef.current?.(result)
        setStatus(
          `Uploaded, verified and published as a social post in ${formatDuration(elapsedMs)}.`,
        )
        setNotice({
          message: `${result.name} uploaded and published as a post in ${formatDuration(elapsedMs)}.`,
          tone: 'success',
        })
      } catch (e) {
        const message = e instanceof Error && !(e as any).code ? friendlySocialError(e) : describeShareError(e)
        patch(id, {
          runState: 'failed',
          evidence: statusFromError(e),
          progress: null,
          error: message,
        })
        setStatus(`Upload failed: ${message}`)
        setNotice({ message, tone: 'error' })
      }
    },
    [patch],
  )

  const runQueue = useCallback(async () => {
    if (busyRef.current) return
    busyRef.current = true
    setBusy(true)
    try {
      while (true) {
        const item = itemsRef.current.find((x) => x.runState === 'pending')
        if (!item) break
        await processOne(item.id)
      }
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }, [processOne])

  const addFiles = useCallback(
    (files: File[], options: UploadOptions) => {
      if (!keyRef.current) {
        setNotice({ message: 'Preparing your identity — try again in a moment.', tone: 'error' })
        return
      }
      const accepted: UploadQueueItem[] = []
      const rejected: string[] = []
      for (const file of files) {
        if (!SUPPORTED.test(String(file.type || '').toLowerCase())) {
          rejected.push(`${file.name}: unsupported format`)
        } else if (file.size > MAX_BYTES) {
          rejected.push(`${file.name}: ${formatBytes(file.size)} exceeds the 20 MiB limit`)
        } else {
          accepted.push({
            id: 'u' + ++nextId,
            file,
            thumbUrl: URL.createObjectURL(file),
            runState: 'pending',
            evidence: evidenceFor('local'),
            progress: null,
            error: '',
            result: null,
            options: { ...options },
          })
        }
      }
      if (accepted.length) {
        commit([...itemsRef.current, ...accepted])
        setStatus(`Uploading ${accepted.length} image${accepted.length > 1 ? 's' : ''}…`)
        void runQueue()
      }
      if (rejected.length) {
        const message = rejected.join('; ')
        setStatus(message)
        setNotice({ message, tone: 'error' })
      }
    },
    [commit, runQueue],
  )

  const removeItem = useCallback(
    (id: string) => {
      const item = itemsRef.current.find((x) => x.id === id)
      if (!item || item.runState === 'running') return
      URL.revokeObjectURL(item.thumbUrl)
      if (item.result) URL.revokeObjectURL(item.result.previewUrl)
      commit(itemsRef.current.filter((x) => x.id !== id))
      setShare((prev) =>
        prev && item.result?.token && prev.result.token === item.result.token ? null : prev,
      )
    },
    [commit],
  )

  const retryItem = useCallback(
    (id: string) => {
      if (busyRef.current) return
      patch(id, {
        runState: 'pending',
        evidence: evidenceFor('local'),
        progress: null,
        error: '',
      })
      void runQueue()
    },
    [patch, runQueue],
  )

  const showShare = useCallback((result: UploadResult, evidence: NetworkEvidence) => {
    setShare({ result, evidence })
  }, [])

  return (
    <UploadContext.Provider
      value={{
        items,
        busy,
        status,
        notice,
        share,
        addFiles,
        removeItem,
        retryItem,
        showShare,
        setNotice,
      }}
    >
      {children}
    </UploadContext.Provider>
  )
}

export function useUpload(): UploadContextValue {
  const value = useContext(UploadContext)
  if (!value) throw Error('useUpload must be used inside UploadProvider')
  return value
}
