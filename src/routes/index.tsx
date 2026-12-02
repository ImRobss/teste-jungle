import { noop } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'

import { featuredQuery, nftListQuery } from '@/features/catalog/api'
import { CatalogSearchBox } from '@/features/catalog/components/catalog-search'
import { CatalogSection } from '@/features/catalog/components/catalog-section'
import { Editorial } from '@/features/catalog/components/editorial'
import { FilterSheet } from '@/features/catalog/components/filter-sheet'
import { Hero } from '@/features/catalog/components/hero'
import { toListParams, validateCatalogSearch } from '@/features/catalog/search'

export const Route = createFileRoute('/')({
  validateSearch: validateCatalogSearch,
  loaderDeps: ({ search }) => toListParams(search),
  // Not awaited: the page renders at once with skeletons and the component owns the errors.
  loader: ({ context: { queryClient }, deps }) => {
    queryClient.query(nftListQuery(deps)).catch(noop)
    queryClient.query(featuredQuery()).catch(noop)
  },
  head: () => ({ meta: [{ title: 'Kurio · Marketplace de NFTs' }] }),
  component: HomePage,
})

function HomePage() {
  return (
    <div className="container-page flex flex-col gap-4 py-4 lg:gap-24 lg:py-8">
      <div className="flex gap-2 lg:hidden">
        <CatalogSearchBox className="flex-1" />
        <FilterSheet />
      </div>
      <Hero />
      <CatalogSection />
      <div className="flex flex-col gap-16 pt-12 lg:gap-24 lg:pt-0">
        <Editorial />
      </div>
    </div>
  )
}
