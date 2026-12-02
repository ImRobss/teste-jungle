import { createFileRoute, Link } from '@tanstack/react-router'
import { z } from 'zod'

import { NftGridSkeleton } from '@/features/catalog/components/nft-card-skeleton'
import { Button } from '@/shared/ui/button'

// Minimal schema so links like `?collection=fotografia` are typed today.
// Phase 4 replaces it with the full catalog search schema (q, filters, sort, page).
const searchSchema = z.object({
  collection: z.string().optional(),
})

export const Route = createFileRoute('/')({
  validateSearch: searchSchema,
  head: () => ({ meta: [{ title: 'Kurio · Marketplace de NFTs' }] }),
  component: HomePage,
})

function HomePage() {
  return (
    <div className="container-page flex flex-col gap-16 py-8 lg:gap-24 lg:py-12">
      {/* Static editorial copy from the Figma hero; the featured carousel comes in phase 4. */}
      <section
        aria-labelledby="hero-title"
        className="flex flex-col gap-4 lg:max-w-[600px] lg:pl-7"
      >
        <p className="text-xs font-medium text-text-primary">Bem-vindo à Kurio</p>
        <h1
          id="hero-title"
          className="text-display-sm font-bold tracking-wide uppercase lg:text-display"
        >
          Seja dono do futuro da arte digital
        </h1>
        <p className="max-w-[540px] text-xs leading-6 text-text-secondary lg:text-sm">
          Descubra NFTs selecionados de criadores emergentes e consagrados. Colecione arte digital
          rara, apoie artistas e tenha uma parte da cultura da internet.
        </p>
        <Button asChild className="mt-4 w-fit font-bold uppercase">
          <Link to="/" hash="catalogo">
            Explorar
          </Link>
        </Button>
      </section>

      <section id="catalogo" aria-labelledby="catalog-title" className="scroll-mt-24">
        <h2 id="catalog-title" className="mb-6 text-h3 font-bold">
          Coleções
        </h2>
        {/* Loading state preview until the catalog query lands (phase 4). */}
        <NftGridSkeleton count={6} />
      </section>
    </div>
  )
}
