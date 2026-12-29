import { useId, useState } from 'react'
import { Check, Copy } from '@phosphor-icons/react'
import { Alert, AlertDescription, AlertTitle } from '../components/alert.tsx'
import { Button } from '../components/button.tsx'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../components/dialog.tsx'
import { Field } from '../components/field.tsx'
import { Input } from '../components/input.tsx'

export function ShareDialog({
  link,
  open,
  onOpenChange,
  onCopy,
  title = 'Share link',
  description = 'Public, immutable link. Anyone with this link can view the image; retrieval depends on Freenet peers and is not a guarantee of permanent availability or deletion.',
}: {
  link: string
  open?: boolean
  onOpenChange?: (open: boolean) => void
  onCopy?: (link: string) => void
  title?: string
  description?: string
}) {
  const inputId = useId()
  const [copiedLink, setCopiedLink] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const copied = copiedLink === link

  function handleOpenChange(next: boolean) {
    if (!next) {
      setCopiedLink(null)
      setError(null)
    }
    onOpenChange?.(next)
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(link)
      setError(null)
      setCopiedLink(link)
      onCopy?.(link)
    } catch {
      setCopiedLink(null)
      setError('Clipboard access failed. Select the link above and copy it manually.')
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <Field label="Image link" htmlFor={inputId}>
          <Input
            id={inputId}
            value={link}
            readOnly
            onFocus={(event) => event.currentTarget.select()}
          />
        </Field>
        {error ? (
          <Alert variant="error">
            <AlertTitle>Copy failed</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : copied ? (
          <p className="fui-field-hint" role="status">
            Copied to clipboard.
          </p>
        ) : null}
        <DialogFooter>
          <Button onClick={handleCopy}>
            {copied ? (
              <>
                <Check size={20} aria-hidden="true" />
                Copied
              </>
            ) : (
              <>
                <Copy size={20} aria-hidden="true" />
                Copy link
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
