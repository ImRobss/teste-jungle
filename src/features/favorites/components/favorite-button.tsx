import { Heart } from 'lucide-react'

import type { Nft, NftSummary } from '@/shared/contracts'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'

import { useFavorite } from '../hooks'

/**
 * `aria-disabled` instead of `disabled` while saving: the button keeps the keyboard focus.
 * Pressed state = filled heart + `aria-pressed` (not only color).
 */
export function FavoriteButton({
  nft,
  variant = 'icon',
  className,
}: {
  nft: NftSummary | Nft
  variant?: 'icon' | 'label'
  className?: string
}) {
  const { isFavorite, busy, toggle } = useFavorite(nft)
  const heart = <Heart className={cn('size-5', isFavorite && 'fill-current')} aria-hidden="true" />

  if (variant === 'label') {
    return (
      <Button
        variant="outline"
        aria-pressed={isFavorite}
        aria-disabled={busy}
        aria-label={`Favoritar ${nft.name}`}
        onClick={toggle}
        className={className}
      >
        {heart}
        {isFavorite ? 'Favorito' : 'Favoritar'}
      </Button>
    )
  }
  return (
    <button
      type="button"
      aria-pressed={isFavorite}
      aria-disabled={busy}
      aria-label={`Favoritar ${nft.name}`}
      onClick={toggle}
      className={cn(
        'grid size-9 cursor-pointer place-items-center rounded-full bg-surface-card text-text-accent transition-opacity hover:bg-surface-dark',
        className,
      )}
    >
      {heart}
    </button>
  )
}
