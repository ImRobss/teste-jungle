import { useRouter } from '@tanstack/react-router'

import { ErrorState } from '@/shared/ui/error-state'

/** A route that could not load (e.g. the session check of a private route failed). */
export function RouteErrorPage({ error }: { error: unknown }) {
  const router = useRouter()
  return (
    <section className="container-page py-16">
      <h1 className="sr-only">Falha ao carregar a página</h1>
      <ErrorState
        title="Não foi possível carregar esta página"
        message={error instanceof Error ? error.message : 'Falha inesperada.'}
        onRetry={() => void router.invalidate()}
      />
    </section>
  )
}
