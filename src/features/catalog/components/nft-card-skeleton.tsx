import { cn } from '@/shared/lib/utils'
import { Skeleton, SkeletonGroup } from '@/shared/ui/skeleton'

import { nftFrameClass, nftGridClass } from './nft-card'

/**
 * Same box as the NFT card (Figma frame 206, FIGMA.md): dark frame around a square
 * 250×250 artwork with 15px radius, then name (16/20) and price (16/20 bold).
 * Matching boxes keep CLS ≈ 0 when the data arrives.
 */
export function NftCardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn('flex flex-col gap-3', className)} data-testid="nft-card-skeleton">
      <div className={nftFrameClass}>
        <Skeleton className="aspect-square w-full rounded-card" />
      </div>
      <div className="flex flex-col gap-1 max-md:px-2">
        <Skeleton shape="text" className="h-5 w-3/4" />
        <Skeleton shape="text" className="h-5 w-1/3" />
      </div>
    </div>
  )
}

export function NftGridSkeleton({
  count = 9,
  label = 'Carregando NFTs…',
  className = nftGridClass,
}: {
  count?: number
  label?: string
  className?: string
}) {
  return (
    <SkeletonGroup label={label}>
      <div className={className}>
        {Array.from({ length: count }, (_, i) => (
          <NftCardSkeleton key={i} />
        ))}
      </div>
    </SkeletonGroup>
  )
}
