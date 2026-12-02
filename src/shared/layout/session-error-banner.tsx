import { TriangleAlert } from 'lucide-react'

import { useSession } from '@/shared/session'
import { Button } from '@/shared/ui/button'

/** The session could not be checked (network, 5xx): the user may be logged in, so say so. */
export function SessionErrorBanner() {
  const { status, retry, retrying } = useSession()
  if (status !== 'error') return null
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 bg-surface-dark px-4 py-2 text-xs text-text-primary"
    >
      <span className="inline-flex items-center gap-2">
        <TriangleAlert className="size-4 text-text-accent" aria-hidden="true" />
        Não foi possível confirmar sua sessão.
      </span>
      <Button variant="link" size="sm" onClick={() => void retry()} disabled={retrying}>
        {retrying ? 'Verificando…' : 'Verificar sessão'}
      </Button>
    </div>
  )
}
