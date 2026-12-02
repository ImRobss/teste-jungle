import { Skeleton, SkeletonGroup } from '@/shared/ui/skeleton'

/** Same boxes as the detail screen: gallery column + info column. */
export function NftDetailSkeleton() {
  return (
    <SkeletonGroup
      label="Carregando NFT…"
      data-testid="detail-skeleton"
      // Keeps the footer below the fold until the content arrives (CLS).
      className="min-h-dvh"
    >
      <div className="grid gap-x-8 gap-y-4 lg:grid-cols-[572px_minmax(0,1fr)]">
        <div className="flex flex-col gap-3 md:flex-row-reverse md:gap-7">
          <div className="min-w-0 flex-1 bg-surface-card max-md:rounded-3xl md:p-5">
            <Skeleton className="aspect-square w-full rounded-3xl md:rounded-[44px] lg:rounded-[28px]" />
          </div>
          <div className="flex gap-3 md:w-[72px] md:flex-col md:gap-4 xl:w-[100px]">
            <Skeleton className="aspect-square max-md:w-14 md:w-full" />
            <Skeleton className="aspect-square max-md:w-14 md:w-full" />
          </div>
        </div>
        <div className="flex flex-col gap-4 max-md:rounded-t-3xl max-md:bg-surface-card max-md:p-6">
          <Skeleton shape="text" className="h-9 w-3/4" />
          <Skeleton shape="text" className="h-8 w-1/3" />
          <Skeleton shape="text" className="h-[72px] w-full" />
          <Skeleton shape="text" className="h-[60px] w-2/3" />
          <Skeleton shape="text" className="h-12 w-full" />
          <Skeleton shape="text" className="h-[88px] w-1/2" />
        </div>
      </div>
    </SkeletonGroup>
  )
}
