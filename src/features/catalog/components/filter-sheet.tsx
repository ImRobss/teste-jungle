import { SlidersHorizontal } from 'lucide-react'

import { Button } from '@/shared/ui/button'
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/shared/ui/sheet'

import { useCatalogList, useCatalogSearch } from '../hooks'
import { countActiveFilters } from '../search'
import { Filters } from './filter-panel'

/** Filters below `lg` (Figma mobile: orange button beside the search box). */
export function FilterSheet() {
  const { search } = useCatalogSearch()
  const { data } = useCatalogList()
  const active = countActiveFilters(search)

  return (
    <Sheet>
      <SheetTrigger asChild>
        <button
          type="button"
          aria-label={active ? `Filtros, ${active} em uso` : 'Filtros'}
          className="relative grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl bg-linear-to-br from-primary-dark to-primary-light text-primary-foreground lg:hidden"
        >
          <SlidersHorizontal className="size-5" aria-hidden="true" />
          {active ? (
            <span
              aria-hidden="true"
              className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full bg-text-primary text-2xs font-bold text-ink"
            >
              {active}
            </span>
          ) : null}
        </button>
      </SheetTrigger>
      <SheetContent side="right" className="w-[min(340px,88vw)] gap-0">
        <SheetHeader className="border-b border-border px-6 py-5">
          <SheetTitle className="text-lg font-bold">Filtros</SheetTitle>
          <SheetDescription className="text-xs">Combine filtros do catálogo</SheetDescription>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto px-6 py-5">
          <Filters />
        </div>
        <SheetFooter className="border-t border-border">
          <SheetClose asChild>
            <Button>{data ? `Ver resultados (${data.total})` : 'Ver resultados'}</Button>
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
