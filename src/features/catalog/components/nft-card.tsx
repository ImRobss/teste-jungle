import { Link } from '@tanstack/react-router'

import { FavoriteButton } from '@/features/favorites/components/favorite-button'
import type { NftSummary } from '@/shared/contracts'
import { cn } from '@/shared/lib/utils'
import { formatEth } from '@/shared/money'
import { Badge } from '@/shared/ui/badge'

import { NftImage } from './nft-image'

/** Two-column grid on phones with the second column lowered (Figma mobile), three on desktop. */
export const nftGridClass =
  'grid grid-cols-2 gap-x-4 gap-y-6 max-md:pb-8 sm:gap-x-6 md:grid-cols-3 lg:gap-x-8 lg:gap-y-12 max-md:[&>*:nth-child(even)]:translate-y-8'

/** Dark frame around the square artwork (Figma frame 206). Shared with the skeleton. */
export const nftFrameClass =
  'relative grid aspect-[258/298] place-items-center bg-surface-card p-1 max-md:rounded-2xl'

const CARD_SIZES = '(min-width: 1024px) 258px, (min-width: 768px) 30vw, 45vw'

export function NftPrice({
  price,
  compareAtPrice,
  className,
}: Pick<NftSummary, 'price' | 'compareAtPrice'> & { className?: string }) {
  return (
    <p className={cn('flex flex-wrap gap-x-3 text-base font-bold text-text-accent', className)}>
      <span>
        {compareAtPrice ? <span className="sr-only">Preço promocional: </span> : null}
        {formatEth(price)}
      </span>
      {compareAtPrice ? (
        <span className="font-normal text-tan">
          <span className="sr-only">Preço anterior: </span>
          <s>{formatEth(compareAtPrice)}</s>
        </span>
      ) : null}
    </p>
  )
}

/** The name link covers the whole card; the favorite button sits above it. */
export function NftCard({ nft, className }: { nft: NftSummary; className?: string }) {
  return (
    <article
      aria-labelledby={`nft-${nft.id}`}
      className={cn('group relative flex min-w-0 flex-col gap-3', className)}
    >
      <div className={nftFrameClass}>
        <NftImage
          image={nft.image}
          sizes={CARD_SIZES}
          className={cn(
            'aspect-square w-full rounded-card object-cover transition-opacity group-hover:opacity-85',
            nft.available === 0 && 'opacity-50',
          )}
        />
        {nft.rare ? (
          <Badge variant="rare" className="absolute top-4 left-0 md:top-6">
            Raro
          </Badge>
        ) : null}
        {nft.available === 0 ? (
          <Badge variant="secondary" className="absolute bottom-6 left-1/2 -translate-x-1/2">
            Esgotado
          </Badge>
        ) : null}
        {/* Desktop: revealed on hover/focus (Figma hover actions); always visible on touch. */}
        <FavoriteButton
          nft={nft}
          className="absolute top-2 right-2 z-10 lg:top-7 lg:right-3 lg:opacity-0 lg:group-focus-within:opacity-100 lg:group-hover:opacity-100 lg:aria-pressed:opacity-100"
        />
      </div>
      <div className="flex flex-col gap-1 max-md:px-2">
        <h3 id={`nft-${nft.id}`} className="truncate text-sm sm:text-base">
          <Link
            to="/nft/$nftId"
            params={{ nftId: nft.id }}
            className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-ring"
          >
            {nft.name}
          </Link>
        </h3>
        <NftPrice price={nft.price} compareAtPrice={nft.compareAtPrice} />
      </div>
    </article>
  )
}
