import { useRef, useState } from 'react'
import type { ChangeEvent, DragEvent, KeyboardEvent } from 'react'
import { UploadSimple } from '@phosphor-icons/react'
import { cn } from '../lib/utils.ts'

function matchesAccept(file: File, accept: string | undefined): boolean {
  if (!accept) return true
  const rules = accept.split(',').map((rule) => rule.trim().toLowerCase()).filter(Boolean)
  if (rules.length === 0) return true
  const type = file.type.toLowerCase()
  const name = file.name.toLowerCase()
  return rules.some((rule) => {
    if (rule === '*/*') return true
    if (rule.startsWith('.')) return name.endsWith(rule)
    if (rule.endsWith('/*')) return type.startsWith(rule.slice(0, -1))
    return type === rule
  })
}

export function UploadDropzone({
  accept,
  multiple = false,
  disabled = false,
  onFiles,
  label = 'Drop images here or choose files',
  hint,
}: {
  accept?: string
  multiple?: boolean
  disabled?: boolean
  onFiles: (files: File[]) => void
  label?: string
  hint?: string
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const dragDepth = useRef(0)
  const [dragging, setDragging] = useState(false)

  function emit(files: File[]) {
    const accepted = files.filter((file) => matchesAccept(file, accept))
    const selected = multiple ? accepted : accepted.slice(0, 1)
    if (selected.length > 0) onFiles(selected)
  }

  function handleInput(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files ?? [])
    event.currentTarget.value = ''
    emit(files)
  }

  function handleDragEnter(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault()
    if (disabled) return
    dragDepth.current += 1
    setDragging(true)
  }

  function handleDragOver(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault()
    event.dataTransfer.dropEffect = disabled ? 'none' : 'copy'
  }

  function handleDragLeave(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault()
    dragDepth.current = Math.max(0, dragDepth.current - 1)
    if (dragDepth.current === 0) setDragging(false)
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault()
    dragDepth.current = 0
    setDragging(false)
    if (disabled) return
    emit(Array.from(event.dataTransfer.files))
  }

  function handleKeyDown(event: KeyboardEvent<HTMLLabelElement>) {
    if (event.target !== event.currentTarget) return
    if (disabled || (event.key !== 'Enter' && event.key !== ' ')) return
    event.preventDefault()
    inputRef.current?.click()
  }

  return (
    <label
      className={cn('fui-dropzone')}
      data-dragging={dragging ? 'true' : 'false'}
      data-disabled={disabled ? 'true' : 'false'}
      tabIndex={disabled ? -1 : 0}
      onKeyDown={handleKeyDown}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <UploadSimple size={24} aria-hidden="true" />
      <span className="fui-dropzone-title">{label}</span>
      {hint ? <span className="fui-dropzone-hint">{hint}</span> : null}
      <input
        ref={inputRef}
        type="file"
        className="fui-sr-only"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        tabIndex={-1}
        onChange={handleInput}
      />
    </label>
  )
}
