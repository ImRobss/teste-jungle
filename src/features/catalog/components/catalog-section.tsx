import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Loader2 } from 'lucide-react'
import { useId } from 'react'

import { NFT_SORTS, NFT_TABS, NftSortSchema, type NftSort, type NftTab } from '@/shared/contracts'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { ErrorState } from '@/shared/ui/error-state'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'

import { featuredQuery } from '../api'
import { useCatalogList, useCatalogSearch } from '../hooks'
import { keepHash } from '../search'
import { CatalogSearchBox } from './catalog-search'
import { Filters } from './filter-panel'
import { NftCard, nftGridClass } from './nft-card'
import { NftGridSkeleton } from './nft-card-skeleton'
import { NftImage } from './nft-image'
import { Pagination } from './pagination'

const TAB_LABELS: Record<NftTab, string> = {
  all: 'Todos os NFTs',
  new: 'Novos lançamentos',
  trending: 'Em alta',
}
const SORT_LABELS: Record<NftSort, string> = {
  recent: 'Listados recentemente',
  'price-asc': 'Menor preço',
  'price-desc': 'Maior preço',
  name: 'Nome (A–Z)',
}

function TabLinks({ current }: { current: NftTab }) {
  return (
    <nav aria-label="Vitrines" className="-mx-1 overflow-x-auto px-1">
      <ul className="flex gap-4 lg:gap-5">
        {NFT_TABS.map((tab) => (
          <li key={tab} className="shrink-0">
            <Link
              to="/"
              search={(prev) => ({
                ...prev,
                tab: tab === 'all' ? undefined : tab,
                page: undefined,
              })}
              hash={keepHash}
              hashScrollIntoView={false}
              resetScroll={false}
              activeOptions={{ exact: true, includeSearch: true }}
              {...(tab === current ? { 'aria-current': 'page' as const } : {})}
              className={cn(
                'inline-flex h-9 items-center border-b-2 border-transparent text-xs whitespace-nowrap hover:text-text-accent sm:text-sm',
                tab === current && 'border-primary font-bold text-text-accent',
              )}
            >
              {TAB_LABELS[tab]}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

function SortSelect() {
  const { search, setFilter } = useCatalogSearch()
  const id = useId()
  return (
    <div className="flex items-center gap-2 text-sm">
      <span id={id}>Ordenar por:</span>
      <Select
        value={search.sort ?? 'recent'}
        onValueChange={(value) => {
          const sort = NftSortSchema.parse(value)
          setFilter({ sort: sort === 'recent' ? undefined : sort })
        }}
      >
        <SelectTrigger aria-labelledby={id}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {NFT_SORTS.map((sort) => (
            <SelectItem key={sort} value={sort}>
              {SORT_LABELS[sort]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

/** Sidebar banner (Figma "NFT EM DESTAQUE / OFERTA LIMITADA"). */
function FeaturedBanner() {
  const { data } = useQuery(featuredQuery())
  const nft = data?.items[1] ?? data?.items[0]
  if (!nft) return null
  return (
    <Link
      to="/nft/$nftId"
      params={{ nftId: nft.id }}
      className="block bg-linear-to-b from-surface-dark to-surface-card pt-5"
      aria-label={`NFT em destaque, oferta limitada: ${nft.name}`}
    >
      <span className="block px-5 text-h2 font-bold text-text-accent uppercase">
        NFT em destaque
      </span>
      <span className="mt-1 block text-center text-h3 font-bold uppercase">Oferta limitada</span>
      <NftImage
        image={nft.image}
        sizes="310px"
        alt=""
        className="mt-2 h-[366px] w-full rounded-2xl object-cover"
      />
    </Link>
  )
}

function Results() {
  const { search, clearFilters } = useCatalogSearch()
  const list = useCatalogList()

  // A failed refetch keeps what is on screen; only a screen with no data becomes an error.
  if (list.isError && !list.data) {
    return (
      <ErrorState
        title="Não foi possível carregar o catálogo"
        message={list.error.message}
        onRetry={() => void list.refetch()}
        retrying={list.isFetching}
      />
    )
  }
  if (!list.data) return <NftGridSkeleton />

  const { items, total, page, pageSize } = list.data
  const pages = Math.ceil(total / pageSize)
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg bg-surface-card px-6 py-16 text-center">
        <p className="text-lg font-bold">Nenhum NFT encontrado</p>
        <p className="max-w-md text-sm text-text-secondary">
          {total > 0
            ? 'Esta página não existe mais para os filtros atuais.'
            : 'Tente outro termo ou remova alguns filtros.'}
        </p>
        {total > 0 ? (
          <Button asChild className="mt-2">
            <Link to="/" search={(prev) => ({ ...prev, page: undefined })} resetScroll={false}>
              Ir para a primeira página
            </Link>
          </Button>
        ) : search.q ||
          search.collections ||
          search.networks ||
          search.minPrice ||
          search.maxPrice ? (
          <Button className="mt-2" onClick={clearFilters}>
            Limpar busca e filtros
          </Button>
        ) : null}
      </div>
    )
  }
  return (
    <div className="flex flex-col gap-10">
      <div
        aria-busy={list.isPlaceholderData}
        className={cn(nftGridClass, 'transition-opacity', list.isPlaceholderData && 'opacity-50')}
        data-testid="nft-grid"
      >
        {items.map((nft) => (
          <NftCard key={nft.id} nft={nft} />
        ))}
      </div>
      <Pagination page={page} pages={pages} />
    </div>
  )
}

export function CatalogSection() {
  const { search } = useCatalogSearch()
  const list = useCatalogList()
  const updating = list.isFetching && list.data !== undefined
  const ready = list.data && !list.isPlaceholderData

  return (
    <section
      id="catalogo"
      aria-labelledby="catalog-title"
      className="grid scroll-mt-24 gap-x-12 lg:grid-cols-[310px_minmax(0,1fr)]"
    >
      <h2 id="catalog-title" className="sr-only">
        Catálogo de NFTs
      </h2>
      <aside aria-label="Filtros" className="hidden flex-col gap-6 lg:flex">
        <div className="bg-surface-card px-5 py-5">
          <Filters />
        </div>
        <FeaturedBanner />
      </aside>

      <div className="flex min-w-0 flex-col gap-4 lg:gap-6">
        <CatalogSearchBox className="hidden lg:block" />
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
          <TabLinks current={search.tab ?? 'all'} />
          <SortSelect />
        </div>
        <div className="flex min-h-5 items-center gap-2 text-xs text-text-secondary">
          <p role="status" aria-live="polite" data-testid="result-count">
            {ready
              ? `${list.data.total} ${list.data.total === 1 ? 'resultado' : 'resultados'}`
              : ''}
          </p>
          {updating ? (
            <span className="inline-flex items-center gap-1" data-testid="catalog-updating">
              <Loader2 className="size-3 animate-spin" aria-hidden="true" />
              Atualizando…
            </span>
          ) : null}
        </div>
        <Results />
      </div>
    </section>
  )
}
