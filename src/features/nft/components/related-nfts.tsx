import { useQuery } from '@tanstack/react-query'

import { nftListQuery } from '@/features/catalog/api'
import { NftCard } from '@/features/catalog/components/nft-card'
import { NftGridSkeleton } from '@/features/catalog/components/nft-card-skeleton'
import { toListParams } from '@/features/catalog/search'
import type { Nft } from '@/shared/contracts'
import { ErrorState } from '@/shared/ui/error-state'

const gridClass =
  'grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-5 lg:gap-x-[26px] max-sm:[&>*:nth-child(5)]:hidden'

/** "Mais desta coleção": up to 5 other NFTs of the same collection. */
export function RelatedNfts({ nft }: { nft: Nft }) {
  const list = useQuery(nftListQuery(toListParams({ collections: [nft.collection] })))
  const items = list.data?.items.filter((i) => i.id !== nft.id).slice(0, 5)
  if (items?.length === 0) return null

  return (
    <section aria-labelledby="related-title">
      <h2
        id="related-title"
        className="mb-8 border-b border-border pb-2 text-lg font-bold text-text-accent"
      >
        Mais desta coleção
      </h2>
      {items ? (
        <div className={gridClass}>
          {items.map((item) => (
            <NftCard key={item.id} nft={item} />
          ))}
        </div>
      ) : list.isError ? (
        <ErrorState
          title="Não foi possível carregar a coleção"
          message={list.error.message}
          onRetry={() => void list.refetch()}
          retrying={list.isFetching}
        />
      ) : (
        <NftGridSkeleton count={5} label="Carregando a coleção…" className={gridClass} />
      )}
    </section>
  )
}
