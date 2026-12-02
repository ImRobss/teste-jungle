import { TriangleAlert } from 'lucide-react'

import { Button } from './button'

/** Failure of a data section: what happened + a retry button. */
export function ErrorState({
  title,
  message,
  onRetry,
  retrying = false,
}: {
  title: string
  message: string
  onRetry: () => void
  retrying?: boolean
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-3 rounded-lg bg-surface-card px-6 py-16 text-center"
    >
      <TriangleAlert className="size-8 text-text-accent" aria-hidden="true" />
      <p className="text-lg font-bold">{title}</p>
      <p className="max-w-md text-sm text-text-secondary">{message}</p>
      <Button className="mt-2" onClick={onRetry} disabled={retrying}>
        {retrying ? 'Tentando…' : 'Tentar novamente'}
      </Button>
    </div>
  )
}
