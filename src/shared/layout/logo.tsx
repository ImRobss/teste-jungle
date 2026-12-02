import { Link } from '@tanstack/react-router'

import { cn } from '@/shared/lib/utils'

/** Figma: the KURIO logo is plain Roboto Mono bold text, not an image. */
export function Logo({ className }: { className?: string }) {
  return (
    <Link
      to="/"
      className={cn('text-sm font-bold tracking-[0.08em] text-text-primary uppercase', className)}
      aria-label="Kurio, página inicial"
    >
      Kurio
    </Link>
  )
}
