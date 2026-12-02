import { CatalogSearchBox } from './catalog-search'
import { CatalogSection } from './catalog-section'
import { Editorial } from './editorial'
import { FilterSheet } from './filter-sheet'
import { Hero } from './hero'

export function HomePage() {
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
