import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'

import type { Image } from '@/shared/contracts'
import { comingSoon } from '@/shared/lib/coming-soon'
import { Button } from '@/shared/ui/button'

import { showcaseQuery } from '../api'
import type { CatalogSearch } from '../search'
import { NftImage } from './nft-image'

/** Editorial copy from the Figma; the artwork comes from the API. Articles are out of scope. */
const promos: { title: string; text: string; art: number; search: CatalogSearch }[] = [
  {
    title: 'Lançamentos gênesis de edição limitada',
    text: 'Colecione edições escassas diretamente dos criadores antes da revelação pública.',
    art: 0,
    search: { tab: 'new' },
  },
  {
    title: 'Arte digital selecionada e muito mais',
    text: 'Explore novos artistas, coleções verificadas e obras digitais que definem a cultura.',
    art: 2,
    search: { collections: ['arte-digital'] },
  },
]

const posts = [
  {
    date: '12 de setembro',
    read: 'Leitura de 6 min',
    title: 'Como funciona a propriedade de NFTs',
    text: 'Aprenda a colecionar, negociar e verificar ativos digitais.',
    art: 2,
  },
  {
    date: '13 de setembro',
    read: 'Leitura de 2 min',
    title: '10 artistas digitais para acompanhar',
    text: 'Conheça criadores que moldam a cultura digital.',
    art: 0,
  },
  {
    date: '15 de setembro',
    read: 'Leitura de 3 min',
    title: 'Raridade, atributos e procedência',
    text: 'Entenda raridade, procedência, direitos autorais e utilidade.',
    art: 1,
  },
  {
    date: '15 de setembro',
    read: 'Leitura de 2 min',
    title: 'Como proteger sua carteira',
    text: 'Proteja sua carteira, seus ativos e sua identidade.',
    art: 6,
  },
]

function Art({
  image,
  sizes,
  className,
}: {
  image: Image | undefined
  sizes: string
  className: string
}) {
  if (!image) return <div className={className} aria-hidden="true" />
  return <NftImage image={image} sizes={sizes} alt="" className={className} />
}

export function Editorial() {
  const { data } = useQuery(showcaseQuery())
  const art = (index: number) => data?.items[index]?.image

  return (
    <>
      <section aria-label="Seleções da Kurio" className="grid gap-7 lg:grid-cols-2">
        {promos.map((promo) => (
          <article
            key={promo.title}
            className="grid grid-cols-[42%_minmax(0,1fr)] overflow-hidden rounded-lg bg-surface-card md:grid-cols-[287px_minmax(0,1fr)]"
          >
            <Art
              image={art(promo.art)}
              sizes="(min-width: 768px) 287px, 42vw"
              className="h-full min-h-[250px] w-full rounded-2xl bg-surface-raised object-cover"
            />
            <div className="flex flex-col items-end justify-center gap-3 p-4 text-right lg:p-7">
              <h2 className="text-base font-bold lg:text-lg">{promo.title}</h2>
              <p className="text-xs leading-5 text-text-secondary lg:text-sm lg:leading-6">
                {promo.text}
              </p>
              <Button asChild>
                <Link
                  to="/"
                  search={promo.search}
                  hash="catalogo"
                  aria-label={`Explorar: ${promo.title}`}
                >
                  Explorar
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </article>
        ))}
      </section>

      <section aria-labelledby="blog-title" className="flex flex-col gap-10">
        <div className="text-center">
          <h2 id="blog-title" className="text-h1 font-bold">
            Diário da Cunhagem
          </h2>
          <p className="mt-2 text-sm text-text-secondary">
            Histórias, guias e insights para colecionadores sobre o universo da propriedade digital.
          </p>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {posts.map((post) => (
            <article
              key={post.title}
              className="flex flex-col overflow-hidden rounded-lg bg-surface-card"
            >
              <Art
                image={art(post.art)}
                sizes="(min-width: 1024px) 282px, (min-width: 640px) 46vw, 90vw"
                className="h-[195px] w-full bg-surface-raised object-cover object-top"
              />
              <div className="flex flex-1 flex-col items-start gap-2 p-4">
                <p className="text-xs text-text-secondary">
                  {post.date} <span aria-hidden="true">|</span> {post.read}
                </p>
                <h3 className="text-base font-bold">{post.title}</h3>
                <p className="text-xs text-text-secondary">{post.text}</p>
                <button
                  type="button"
                  aria-label={`Ler mais: ${post.title}`}
                  onClick={() => comingSoon('Diário da Cunhagem')}
                  className="mt-auto inline-flex min-h-8 cursor-pointer items-center gap-1 text-xs font-bold text-text-accent hover:underline"
                >
                  Ler mais
                  <ArrowRight className="size-3" aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </>
  )
}
