import { useQuery } from '@tanstack/react-query'
import { useMatch, useNavigate } from '@tanstack/react-router'
import { useCallback } from 'react'

import { nftListQuery } from './api'
import { keepHash, toListParams, withFilter, type CatalogSearch } from './search'

const NO_SEARCH: CatalogSearch = {}

/** The home is also drawn behind the login dialog, where the URL has no catalog state. */
function useHomeSearch(): CatalogSearch {
  return useMatch({ from: '/', shouldThrow: false, select: (m) => m.search }) ?? NO_SEARCH
}

/** Catalog state lives in the URL; this reads it and writes it (one history entry per change). */
export function useCatalogSearch() {
  const search = useHomeSearch()
  const navigate = useNavigate({ from: '/' })

  const setFilter = useCallback(
    (patch: CatalogSearch | ((prev: CatalogSearch) => CatalogSearch)) =>
      void navigate({
        search: (prev) => withFilter(prev, typeof patch === 'function' ? patch(prev) : patch),
        hash: keepHash,
        hashScrollIntoView: false,
        resetScroll: false,
      }),
    [navigate],
  )
  const clearFilters = useCallback(
    () =>
      setFilter({
        q: undefined,
        collections: undefined,
        networks: undefined,
        minPrice: undefined,
        maxPrice: undefined,
      }),
    [setFilter],
  )
  return { search, setFilter, clearFilters }
}

export function useCatalogList() {
  return useQuery(nftListQuery(toListParams(useHomeSearch())))
}
