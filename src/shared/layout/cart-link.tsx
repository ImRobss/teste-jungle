import { Link } from '@tanstack/react-router'
import { ShoppingCart } from 'lucide-react'

import { cn } from '@/shared/lib/utils'

interface CartLinkProps {
  /** Item count from the cart query (phase 5). Hidden while unknown or zero. */
  count?: number | undefined
  className?: string
}

export function CartLink({ count, className }: CartLinkProps) {
  const hasItems = count !== undefined && count > 0
  const label = hasItems ? `Carrinho, ${count} ${count === 1 ? 'item' : 'itens'}` : 'Carrinho'
  return (
    <Link
      to="/carrinho"
      aria-label={label}
      className={cn(
        'relative grid size-10 place-items-center rounded-full text-text-primary transition-colors hover:text-text-accent data-[status=active]:text-text-accent',
        className,
      )}
    >
      <ShoppingCart className="size-6" aria-hidden="true" strokeWidth={1.75} />
      {hasItems ? (
        <span
          aria-hidden="true"
          className="absolute top-1 right-0.5 grid min-w-4 place-items-center rounded-full bg-primary px-1 text-2xs leading-4 font-bold text-primary-foreground"
        >
          {count > 99 ? '99+' : count}
        </span>
      ) : null}
    </Link>
  )
}
