import { Check } from 'lucide-react'
import { useId, useState } from 'react'

import { CollectionSchema, NetworkSchema, type NftListResponse } from '@/shared/contracts'
import { cn } from '@/shared/lib/utils'
import { formatEth, fromHundredths, toHundredths } from '@/shared/money'
import { Button } from '@/shared/ui/button'
import { Skeleton, SkeletonGroup } from '@/shared/ui/skeleton'
import { Slider } from '@/shared/ui/slider'

import { useCatalogList, useCatalogSearch } from '../hooks'
import { countActiveFilters, toggle } from '../search'

type Facets = NftListResponse['facets']
type Facet = Facets['collections'][number]

const titleClass = 'text-base font-bold'

function FacetList({
  title,
  facets,
  selected,
  onToggle,
}: {
  title: string
  facets: Facet[]
  selected: readonly string[]
  onToggle: (value: string) => void
}) {
  const id = useId()
  return (
    <div role="group" aria-labelledby={id}>
      <h3 id={id} className={titleClass}>
        {title}
      </h3>
      <ul className="mt-2 flex flex-col">
        {facets.map(({ value, label, count }) => {
          const checked = selected.includes(value)
          return (
            <li key={value}>
              <label
                className={cn(
                  'flex min-h-10 cursor-pointer items-center gap-2 rounded-sm pr-1 pl-3 text-sm text-text-secondary transition-colors hover:text-text-accent has-focus-visible:outline-2 has-focus-visible:outline-ring',
                  checked && 'font-bold text-text-accent',
                )}
              >
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={checked}
                  onChange={() => onToggle(value)}
                />
                {label}
                {checked ? <Check className="size-4" aria-hidden="true" /> : null}
                <span className="ml-auto" aria-hidden="true">
                  ({count})
                </span>
                <span className="sr-only">
                  , {count} {count === 1 ? 'resultado' : 'resultados'}
                </span>
              </label>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** Two-thumb slider in hundredths of ETH; only "Aplicar" changes the URL. */
function PriceFilter({
  range,
  min,
  max,
  onApply,
}: {
  range: Facets['priceRange']
  min: string | undefined
  max: string | undefined
  onApply: (min: string | undefined, max: string | undefined) => void
}) {
  const id = useId()
  const low = toHundredths(range.min, 'floor')
  const high = Math.max(toHundredths(range.max, 'ceil'), low + 1)
  const clamp = (n: number) => Math.min(Math.max(n, low), high)
  // null = no bound: the thumb follows the catalog range if an event moves it.
  const [bounds, setBounds] = useState({
    min: min ? toHundredths(min, 'floor') : null,
    max: max ? toHundredths(max, 'ceil') : null,
  })
  const from = clamp(bounds.min ?? low)
  const to = clamp(bounds.max ?? high)
  const text = (n: number) => formatEth(fromHundredths(n), { unit: false })

  return (
    <div role="group" aria-labelledby={id}>
      <h3 id={id} className={titleClass}>
        Faixa de preço
      </h3>
      <div className="mt-2 flex flex-col items-start gap-2 pl-3">
        <Slider
          value={[from, to]}
          min={low}
          max={high}
          step={1}
          onValueChange={([a = low, b = high]) =>
            setBounds({ min: a > low ? a : null, max: b < high ? b : null })
          }
          thumbLabels={['Preço mínimo', 'Preço máximo']}
          valueText={(n) => formatEth(fromHundredths(n))}
        />
        <p className="text-sm">
          Preço: {text(from)} - {text(to)} ETH
        </p>
        <Button
          className="font-bold"
          onClick={() =>
            onApply(
              from > low ? fromHundredths(from) : undefined,
              to < high ? fromHundredths(to) : undefined,
            )
          }
        >
          Aplicar
        </Button>
      </div>
    </div>
  )
}

function FilterPanel({ facets }: { facets: Facets }) {
  const { search, setFilter, clearFilters } = useCatalogSearch()
  const { minPrice, maxPrice } = search
  const hasFilters = countActiveFilters(search) > 0

  return (
    <div className="flex flex-col gap-8">
      <FacetList
        title="Coleções"
        facets={facets.collections}
        selected={search.collections ?? []}
        onToggle={(raw) =>
          setFilter((prev) => ({
            ...prev,
            collections: toggle(prev.collections, CollectionSchema.parse(raw)),
          }))
        }
      />
      <PriceFilter
        // Remounts with the URL values when they change elsewhere (history, clear).
        key={`${minPrice}|${maxPrice}`}
        range={facets.priceRange}
        min={minPrice}
        max={maxPrice}
        onApply={(min, max) => setFilter({ minPrice: min, maxPrice: max })}
      />
      <FacetList
        title="Rede"
        facets={facets.networks}
        selected={search.networks ?? []}
        onToggle={(raw) =>
          setFilter((prev) => ({
            ...prev,
            networks: toggle(prev.networks, NetworkSchema.parse(raw)),
          }))
        }
      />
      {hasFilters ? (
        <Button variant="outline" onClick={clearFilters}>
          Limpar filtros
        </Button>
      ) : null}
    </div>
  )
}

/** Same content in the desktop sidebar and in the mobile sheet. */
export function Filters() {
  const list = useCatalogList()
  const { search, clearFilters } = useCatalogSearch()
  if (list.data) return <FilterPanel facets={list.data.facets} />
  if (!list.isError) return <FilterPanelSkeleton />
  return (
    <div className="flex flex-col items-start gap-3 text-sm text-text-secondary">
      <p>Filtros indisponíveis até o catálogo carregar.</p>
      {countActiveFilters(search) > 0 ? (
        <Button variant="outline" onClick={clearFilters}>
          Limpar filtros
        </Button>
      ) : null}
    </div>
  )
}

function FilterPanelSkeleton() {
  return (
    <SkeletonGroup label="Carregando filtros…" className="flex flex-col gap-8">
      {[9, 3].map((rows) => (
        <div key={rows} className="flex flex-col">
          <Skeleton shape="text" className="mb-2 h-5 w-28" />
          {Array.from({ length: rows }, (_, i) => (
            <div key={i} className="flex h-10 items-center pl-3">
              <Skeleton shape="text" className="h-4 w-full" />
            </div>
          ))}
        </div>
      ))}
    </SkeletonGroup>
  )
}
