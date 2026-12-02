import { Link, useCanGoBack, useNavigate, useRouter } from '@tanstack/react-router'
import { ChevronLeft } from 'lucide-react'

/** Desktop: breadcrumb. Phones: back button + centered title (Figma mobile). */
export function PageHeader({
  title,
  current,
  titleId,
}: {
  title: string
  current: string
  titleId: string
}) {
  const router = useRouter()
  const canGoBack = useCanGoBack()
  const navigate = useNavigate()
  return (
    <div className="mb-4 md:mb-2">
      <nav aria-label="Trilha" className="text-sm font-bold max-md:hidden">
        <ol className="flex gap-2">
          <li>
            <Link to="/" className="hover:text-text-accent">
              Início
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link to="/" hash="catalogo" className="hover:text-text-accent">
              Mercado
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page">{current}</li>
        </ol>
      </nav>
      <div className="flex items-center max-md:pr-9">
        <button
          type="button"
          aria-label="Voltar"
          onClick={() => {
            if (canGoBack) router.history.back()
            else void navigate({ to: '/' })
          }}
          className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full border border-border bg-surface-card text-text-primary md:hidden"
        >
          <ChevronLeft className="size-5" aria-hidden="true" />
        </button>
        <h1
          id={titleId}
          tabIndex={-1}
          className="flex-1 text-center text-h3 font-bold outline-none md:sr-only"
        >
          {title}
        </h1>
      </div>
    </div>
  )
}
