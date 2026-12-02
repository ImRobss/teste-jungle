import { useQuery } from '@tanstack/react-query'
import { Link, useCanGoBack, useNavigate, useRouter } from '@tanstack/react-router'
import { ChevronLeft, CircleAlert, Mail, ShoppingCart, Star } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { useAddToCart } from '@/features/cart/use-add-to-cart'
import { NftPrice } from '@/features/catalog/components/nft-card'
import { FavoriteButton } from '@/features/favorites/components/favorite-button'
import { ApiRequestError } from '@/shared/api'
import { NETWORK_LABELS, type Nft } from '@/shared/contracts'
import { LinkedInIcon, XIcon } from '@/shared/layout/social-icons'
import { cn } from '@/shared/lib/utils'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { ErrorState } from '@/shared/ui/error-state'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs'

import { nftQuery } from '../api'
import { clampQuantity, editionLimit, pickEdition } from '../purchase'
import { EditionPicker } from './edition-picker'
import { NftDetailSkeleton } from './nft-detail-skeleton'
import { NftGallery } from './nft-gallery'
import { QuantityStepper } from './quantity-stepper'
import { RelatedNfts } from './related-nfts'

export function NftDetail({ nftId }: { nftId: string }) {
  const query = useQuery(nftQuery(nftId))

  if (query.data) return <Loaded nft={query.data} />
  if (!query.isError) {
    return (
      <div className="container-page py-4 lg:py-8">
        <NftDetailSkeleton />
      </div>
    )
  }
  if (query.error instanceof ApiRequestError && query.error.status === 404) return <NftNotFound />
  return (
    <div className="container-page py-8">
      <h1 className="sr-only">Detalhes do NFT</h1>
      <ErrorState
        title="Não foi possível carregar este NFT"
        message={query.error.message}
        onRetry={() => void query.refetch()}
        retrying={query.isFetching}
      />
    </div>
  )
}

function NftNotFound() {
  return (
    <section className="container-page flex flex-col items-center gap-6 py-24 text-center">
      <p className="text-display-sm font-bold text-text-accent">404</p>
      <h1 className="text-h2 font-bold">NFT não encontrado</h1>
      <p className="max-w-md text-sm text-text-secondary">
        Este NFT não existe ou não está mais disponível no marketplace.
      </p>
      <Button asChild>
        <Link to="/" hash="catalogo">
          Explorar o catálogo
        </Link>
      </Button>
    </section>
  )
}

function Rating({ rating, className }: { rating: Nft['rating']; className?: string }) {
  const filled = Math.round(rating.average)
  return (
    <p className={cn('items-center gap-1 text-sm', className)}>
      <span className="sr-only">Nota {rating.average} de 5, </span>
      {Array.from({ length: 5 }, (_, i) => (
        <Star
          key={i}
          aria-hidden="true"
          className={cn('size-4 text-primary', i < filled && 'fill-current')}
        />
      ))}
      <span>{rating.count} avaliações de colecionadores</span>
    </p>
  )
}

function ShareLinks({ name }: { name: string }) {
  const url = encodeURIComponent(window.location.href)
  const text = encodeURIComponent(name)
  const links = [
    {
      label: 'LinkedIn',
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${url}`,
      icon: <LinkedInIcon className="size-4" />,
    },
    {
      label: 'e-mail',
      href: `mailto:?subject=${text}&body=${url}`,
      icon: <Mail className="size-4" aria-hidden="true" />,
    },
    {
      label: 'X (Twitter)',
      href: `https://x.com/intent/tweet?text=${text}&url=${url}`,
      icon: <XIcon className="size-4" />,
    },
  ]
  return (
    <div className="flex flex-wrap items-center gap-1 text-sm font-bold">
      Compartilhar este NFT:
      {links.map(({ label, href, icon }) => (
        <a
          key={label}
          href={href}
          target="_blank"
          rel="noreferrer"
          aria-label={`Compartilhar por ${label}`}
          className="grid size-8 place-items-center rounded-full hover:text-text-accent"
        >
          {icon}
        </a>
      ))}
    </div>
  )
}

function BackButton() {
  const router = useRouter()
  const canGoBack = useCanGoBack()
  const navigate = useNavigate()
  return (
    <button
      type="button"
      aria-label="Voltar"
      onClick={() => (canGoBack ? router.history.back() : void navigate({ to: '/' }))}
      className="grid size-9 cursor-pointer place-items-center rounded-full bg-surface-card text-text-primary"
    >
      <ChevronLeft className="size-5" aria-hidden="true" />
    </button>
  )
}

function Loaded({ nft }: { nft: Nft }) {
  const navigate = useNavigate()
  const [chosenId, setChosenId] = useState<string | null>(null)
  const [wanted, setWanted] = useState(1)
  const addToCart = useAddToCart()

  const edition = pickEdition(nft.editions, chosenId)
  const limit = edition ? editionLimit(nft, edition) : 0
  const soldOut = limit === 0
  // Derived: an `nft.updated` that lowers the stock also lowers the quantity on screen.
  const quantity = clampQuantity(wanted, limit)
  const allSoldOut = nft.available === 0

  const add = (thenGoToCart: boolean) => {
    if (!edition || soldOut || addToCart.busy) return
    addToCart.mutate(
      { line: { nftId: nft.id, editionId: edition.id, quantity }, limit },
      {
        onSuccess: () => {
          toast.success(`${nft.name} (${edition.label}) foi para o carrinho.`)
          if (thenGoToCart) void navigate({ to: '/carrinho' })
        },
        onError: (error) =>
          toast.error('Não foi possível adicionar ao carrinho.', { description: error.message }),
      },
    )
  }

  return (
    <div className="container-page flex flex-col gap-12 py-4 max-md:pb-44 lg:gap-24 lg:py-6">
      <div>
        <nav aria-label="Trilha" className="mb-3 text-sm font-bold max-md:hidden">
          <ol className="flex gap-2">
            <li>
              <Link to="/" className="hover:text-text-accent">
                Início
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link to="/" hash="catalogo" className="hover:text-text-accent">
                Mercado
              </Link>
            </li>
          </ol>
        </nav>
        <div className="mb-3 flex items-center justify-between md:hidden">
          <BackButton />
          <FavoriteButton nft={nft} />
        </div>

        <article className="grid items-start gap-x-8 lg:grid-cols-[572px_minmax(0,1fr)]">
          <NftGallery nft={nft} />

          <div className="relative flex flex-col gap-4 max-md:-mx-6 max-md:mt-4 max-md:rounded-t-[32px] max-md:bg-surface-card max-md:p-6 md:max-lg:mt-8">
            <div className="flex items-center justify-between gap-3">
              <h1 className="text-h3 font-bold md:text-h1">{nft.name}</h1>
              <p className="inline-flex shrink-0 items-center gap-1 rounded-full border border-primary px-2 py-0.5 text-sm md:hidden">
                <Star className="size-4 fill-current text-amber" aria-hidden="true" />
                <span className="sr-only">Nota </span>
                {nft.rating.average}
                <span className="text-text-secondary">
                  ({nft.rating.count}
                  <span className="sr-only"> avaliações</span>)
                </span>
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2 max-md:hidden">
              <NftPrice price={nft.price} compareAtPrice={nft.compareAtPrice} className="text-h2" />
              <Rating rating={nft.rating} className="flex" />
            </div>
            <div>
              <h2 className="mb-2 text-sm font-bold max-md:sr-only">Sobre este NFT:</h2>
              <p className="text-sm leading-6 text-text-secondary">{nft.description}</p>
            </div>

            <EditionPicker
              editions={nft.editions}
              selectedId={edition?.id ?? null}
              onSelect={setChosenId}
            />
            <p role="status" className="text-xs text-text-secondary" data-testid="stock">
              {soldOut ? (
                <span className="inline-flex items-center gap-2 font-bold text-text-coral">
                  <CircleAlert className="size-4" aria-hidden="true" />
                  {allSoldOut
                    ? 'NFT esgotado em todas as edições.'
                    : `A edição ${edition?.label ?? ''} esgotou. Escolha outra edição.`}
                </span>
              ) : quantity >= limit ? (
                `Limite desta edição: ${limit} ${limit === 1 ? 'unidade' : 'unidades'} por pedido.`
              ) : (
                `${edition?.available ?? 0} disponíveis nesta edição.`
              )}
            </p>

            {/* Phones: bar fixed at the bottom, replacing the tab bar (Figma mobile). */}
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-40 max-md:rounded-t-[32px] max-md:bg-surface-card max-md:px-6 max-md:pt-4 max-md:pb-[calc(1rem+env(safe-area-inset-bottom))] max-md:shadow-fab">
              <div className="flex items-center gap-3">
                <span className="text-sm text-text-secondary md:hidden" aria-hidden="true">
                  Qtd.
                </span>
                <QuantityStepper value={quantity} max={limit} onChange={setWanted} />
              </div>
              <NftPrice
                price={nft.price}
                compareAtPrice={nft.compareAtPrice}
                className="justify-end text-h3 md:hidden"
              />
              <div className="flex gap-2 max-md:w-full max-md:gap-3">
                <Button
                  onClick={() => add(true)}
                  disabled={soldOut}
                  aria-disabled={addToCart.busy}
                  className="font-bold max-md:h-14 max-md:flex-1 max-md:rounded-full max-md:text-base md:w-[130px] md:uppercase"
                >
                  {soldOut ? 'Esgotado' : 'Comprar'}
                  <span className="sr-only"> {nft.name}</span>
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => add(false)}
                  disabled={soldOut}
                  aria-disabled={addToCart.busy}
                  aria-label="Adicionar ao carrinho"
                  className="max-md:size-14 max-md:rounded-full"
                >
                  <ShoppingCart className="size-5" aria-hidden="true" />
                </Button>
                <FavoriteButton nft={nft} variant="label" className="w-[130px] max-md:hidden" />
              </div>
            </div>

            <dl className="flex flex-col gap-3 text-sm text-tan">
              {[
                ['ID do token', nft.tokenId],
                ['Coleção', nft.collectionName],
                ['Atributos', nft.attributes.join(', ')],
              ].map(([term, value]) => (
                <div key={term} className="flex flex-wrap gap-x-2">
                  <dt>{term}:</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            {nft.rare ? <Badge variant="rare">Raro</Badge> : null}
            <ShareLinks name={nft.name} />
          </div>
        </article>
      </div>

      <Tabs defaultValue="details">
        <TabsList aria-label="Informações do NFT">
          <TabsTrigger value="details">Detalhes do NFT</TabsTrigger>
          <TabsTrigger value="reviews">
            Avaliações de colecionadores ({nft.rating.count})
          </TabsTrigger>
        </TabsList>
        <TabsContent
          value="details"
          className="flex flex-col gap-4 text-sm leading-6 text-text-secondary"
        >
          {nft.details.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          <dl className="flex flex-col gap-3 [&_dt]:font-bold [&_dt]:text-text-primary">
            <div>
              <dt>Rede:</dt>
              <dd>
                Cunhado na {NETWORK_LABELS[nft.network]} com procedência imutável e metadados
                armazenados no IPFS.
              </dd>
            </div>
            <div>
              <dt>Contrato:</dt>
              <dd className="break-all">{nft.contractAddress}</dd>
            </div>
            <div>
              <dt>Direitos autorais:</dt>
              <dd>{nft.royaltyPercent}% ao criador nas vendas secundárias.</dd>
            </div>
          </dl>
        </TabsContent>
        <TabsContent value="reviews" className="flex flex-col gap-2 text-sm text-text-secondary">
          <Rating rating={nft.rating} className="flex text-text-primary" />
          <p>Nota média {nft.rating.average} de 5. Os comentários não fazem parte desta versão.</p>
        </TabsContent>
      </Tabs>

      <RelatedNfts nft={nft} />
    </div>
  )
}
