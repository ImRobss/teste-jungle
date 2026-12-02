import { noop } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'

import { featuredQuery, nftListQuery } from '@/features/catalog/api'
import { HomePage } from '@/features/catalog/components/home-page'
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
