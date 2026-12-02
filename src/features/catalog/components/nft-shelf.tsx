import { useQuery } from '@tanstack/react-query'
import { useId } from 'react'

import { ErrorState } from '@/shared/ui/error-state'

import { nftListQuery } from '../api'
import { toListParams, type CatalogSearch } from '../search'
import { NftCard } from './nft-card'
import { NftGridSkeleton } from './nft-card-skeleton'

const gridClass =
  'grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-5 lg:gap-x-[26px] max-sm:[&>*:nth-child(5)]:hidden'

/** One row of up to 5 NFTs from a catalog search, without the ones already on screen. */
export function NftShelf({
  title,
  search,
  excludeIds,
  errorTitle,
}: {
  title: string
  search: CatalogSearch
  excludeIds: readonly string[]
  errorTitle: string
}) {
  const titleId = useId()
  const list = useQuery(nftListQuery(toListParams(search)))
  const items = list.data?.items.filter((i) => !excludeIds.includes(i.id)).slice(0, 5)
  if (items?.length === 0) return null

  return (
    <section aria-labelledby={titleId}>
      <h2
        id={titleId}
        className="mb-8 border-b border-border pb-2 text-lg font-bold text-text-accent"
      >
        {title}
      </h2>
      {items ? (
        <div className={gridClass}>
          {items.map((item) => (
            <NftCard key={item.id} nft={item} />
          ))}
        </div>
      ) : list.isError ? (
        <ErrorState
          title={errorTitle}
          message={list.error.message}
          onRetry={() => void list.refetch()}
          retrying={list.isFetching}
        />
      ) : (
        <NftGridSkeleton count={5} label={`Carregando: ${title}…`} className={gridClass} />
      )}
    </section>
  )
}
