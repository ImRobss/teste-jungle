import { Link } from '@tanstack/react-router'
import { ChevronLeft, ChevronRight } from 'lucide-react'

import { cn } from '@/shared/lib/utils'

import { keepHash } from '../search'

const boxClass =
  'grid size-9 place-items-center rounded-sm border border-border text-base transition-colors hover:border-primary aria-[current=page]:border-primary aria-[current=page]:bg-primary aria-[current=page]:font-bold aria-[current=page]:text-primary-foreground'

/** At most 4 numbers around the current page (Figma: 1 2 3 4 ›). */
function pageWindow(page: number, pages: number): number[] {
  const start = Math.max(1, Math.min(page - 1, pages - 3))
  return Array.from({ length: Math.min(4, pages) }, (_, i) => start + i)
}

function PageLink({
  page,
  label,
  current = false,
  children,
}: {
  page: number
  label: string
  current?: boolean
  children: React.ReactNode
}) {
  return (
    <Link
      to="/"
      search={(prev) => ({ ...prev, page: page > 1 ? page : undefined })}
      hash={keepHash}
      hashScrollIntoView={false}
      resetScroll={false}
      // The router's own "active" logic would mark every page link of the same path.
      activeOptions={{ exact: true, includeSearch: true }}
      aria-label={label}
      {...(current ? { 'aria-current': 'page' as const } : {})}
      className={cn(boxClass)}
      onClick={() => document.getElementById('catalogo')?.scrollIntoView()}
    >
      {children}
    </Link>
  )
}

export function Pagination({ page, pages }: { page: number; pages: number }) {
  if (pages <= 1) return null
  return (
    <nav aria-label="Paginação" className="flex justify-center gap-2 lg:justify-end">
      {page > 1 ? (
        <PageLink page={page - 1} label="Página anterior">
          <ChevronLeft className="size-5" aria-hidden="true" />
        </PageLink>
      ) : null}
      {pageWindow(page, pages).map((n) => (
        <PageLink key={n} page={n} label={`Página ${n}`} current={n === page}>
          {n}
        </PageLink>
      ))}
      {page < pages ? (
        <PageLink page={page + 1} label="Próxima página">
          <ChevronRight className="size-5" aria-hidden="true" />
        </PageLink>
      ) : null}
    </nav>
  )
}
