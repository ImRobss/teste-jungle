import { Button } from '@/shared/ui/button'

/** Shown when the app cannot start. Rendered outside the router, so no `Link` here. */
export function BootErrorPage() {
  return (
    <main className="container-page flex min-h-dvh flex-col items-center justify-center gap-6 py-24 text-center">
      <div role="alert" className="flex flex-col items-center gap-6">
        <h1 className="text-h2 font-bold">Não foi possível iniciar a aplicação</h1>
        <p className="max-w-md text-sm text-text-secondary">
          O ambiente simulado depende de um service worker, e o navegador não permitiu iniciá-lo.
          Saia da navegação privada ou libere os dados do site e tente de novo.
        </p>
      </div>
      <Button onClick={() => window.location.reload()}>Tentar novamente</Button>
    </main>
  )
}
