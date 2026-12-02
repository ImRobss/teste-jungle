import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'
import { useState } from 'react'

import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { Skeleton } from '@/shared/ui/skeleton'

import { featuredQuery } from '../api'
import { NftImage } from './nft-image'

/**
 * Featured NFTs. The slides only change by hand (no autoplay: WCAG 2.2.2). On phones it becomes
 * the compact gradient card of the Figma mobile frame.
 */
export function Hero() {
  const featured = useQuery(featuredQuery())
  const [index, setIndex] = useState(0)
  const items = featured.data?.items ?? []
  const current = items[index] ?? items[0]

  return (
    <section
      aria-labelledby="hero-title"
      className="relative grid grid-cols-[minmax(0,1fr)_38%] gap-x-3 rounded-2xl bg-linear-to-br from-surface-dark via-border-soft to-surface-raised p-4 pb-9 lg:grid-cols-[minmax(0,1fr)_450px] lg:gap-x-8 lg:rounded-none lg:bg-none lg:p-0"
    >
      <div className="flex flex-col items-start gap-1 lg:gap-4 lg:pt-10 lg:pl-10">
        <p className="text-xs font-medium text-text-primary lg:text-sm lg:tracking-wide">
          Bem-vindo à Kurio
        </p>
        <h1
          id="hero-title"
          className="text-lg font-bold tracking-wide uppercase md:text-display-sm lg:max-w-[600px] lg:text-display"
        >
          Seja dono do futuro da arte digital
        </h1>
        <p className="max-w-[560px] text-xs leading-[18px] text-text-secondary lg:text-sm lg:leading-6">
          Descubra NFTs selecionados de criadores emergentes e consagrados.
          <span className="max-lg:hidden">
            {' '}
            Colecione arte digital rara, apoie artistas e tenha uma parte da cultura da internet.
          </span>
        </p>
        <Button asChild className="mt-4 hidden px-7 text-base font-bold uppercase lg:inline-flex">
          <Link to="/" hash="catalogo">
            Explorar
          </Link>
        </Button>
        <Link
          to="/"
          hash="catalogo"
          className="inline-flex min-h-8 items-center gap-2 text-sm font-bold text-text-accent uppercase lg:hidden"
        >
          Explorar
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>

      <div className="aspect-square w-full self-center overflow-hidden rounded-2xl lg:rounded-3xl">
        {current ? (
          <Link
            to="/nft/$nftId"
            params={{ nftId: current.id }}
            aria-label={`Ver ${current.name}`}
            className="block"
          >
            <NftImage
              image={current.image}
              sizes="(min-width: 1024px) 450px, 38vw"
              priority
              className="aspect-square w-full object-cover"
            />
          </Link>
        ) : featured.isPending ? (
          <Skeleton className="size-full rounded-none" data-testid="hero-skeleton" />
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-2 bg-surface-card p-2 text-center text-xs text-text-secondary">
            {featured.isError ? (
              <>
                <p>Destaques indisponíveis.</p>
                <Button variant="link" size="sm" onClick={() => void featured.refetch()}>
                  Recarregar destaques
                </Button>
              </>
            ) : (
              <p>Sem destaques agora.</p>
            )}
          </div>
        )}
      </div>

      {items.length > 1 ? (
        <div
          role="group"
          aria-label="Destaques"
          className="absolute bottom-1 left-1/2 flex -translate-x-1/2 lg:bottom-8"
        >
          {items.map((nft, i) => (
            <button
              key={nft.id}
              type="button"
              aria-label={`Destaque ${i + 1}: ${nft.name}`}
              aria-current={nft.id === current?.id}
              onClick={() => setIndex(i)}
              className="grid size-6 cursor-pointer place-items-center"
            >
              <span
                className={cn(
                  'size-2 rounded-full border border-primary transition-all',
                  nft.id === current?.id && 'w-4 bg-primary',
                )}
              />
            </button>
          ))}
        </div>
      ) : null}
    </section>
  )
}
