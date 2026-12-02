import { Link } from '@tanstack/react-router'

import { Button } from '@/shared/ui/button'

export function NotFoundPage() {
  return (
    <section
      className="container-page flex flex-col items-center gap-6 py-24 text-center"
      aria-labelledby="not-found-title"
    >
      <p className="text-display-sm font-bold text-text-accent">404</p>
      <h1 id="not-found-title" className="text-h2 font-bold">
        Página não encontrada
      </h1>
      <p className="max-w-md text-sm text-text-secondary">
        O endereço que você acessou não existe ou foi removido.
      </p>
      <Button asChild>
        <Link to="/">Voltar ao início</Link>
      </Button>
    </section>
  )
}
