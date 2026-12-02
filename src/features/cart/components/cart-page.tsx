import { Link } from '@tanstack/react-router'
import { CircleAlert, ShoppingCart } from 'lucide-react'
import { toast } from 'sonner'

import { NftShelf } from '@/features/catalog/components/nft-shelf'
import { PageHeader } from '@/shared/layout/page-header'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { ErrorState } from '@/shared/ui/error-state'
import { Skeleton, SkeletonGroup } from '@/shared/ui/skeleton'

import { useCart, useCartQuote, useChangeCart, type CartLine } from '../hooks'
import { usePriceChanges } from '../seen-prices'
import { CartLineRow, CartLineSkeleton } from './cart-line-row'
import { ChangeList } from './change-list'
import { CouponForm } from './coupon-form'
import { QuoteTotals } from './quote-totals'
import { cartGridClass } from './styles'

const TITLE_ID = 'cart-title'
/** The bottom panel of the phone layout reaches the screen edges. */
const panelClass =
  'max-md:-mx-6 max-md:mt-2 max-md:rounded-t-[32px] max-md:bg-surface-card max-md:px-6 max-md:py-6'
const layoutClass =
  'grid items-start gap-x-8 gap-y-6 lg:grid-cols-[minmax(0,1fr)_332px] xl:gap-x-[86px]'

export function CartPage() {
  const cart = useCart()
  return (
    <div className="container-page flex flex-col gap-16 py-6">
      <section aria-labelledby={TITLE_ID}>
        <PageHeader title="Carrinho de NFTs" current="Carrinho" titleId={TITLE_ID} />
        {cart.lines === undefined ? (
          cart.error ? (
            <ErrorState
              title="Não foi possível carregar o carrinho"
              message={cart.error.message}
              onRetry={cart.retry}
              retrying={cart.retrying}
            />
          ) : (
            <CartSkeleton />
          )
        ) : cart.lines.length === 0 ? (
          <EmptyCart />
        ) : (
          <CartContent cart={cart} lines={cart.lines} />
        )}
      </section>
      <NftShelf
        title="Colecionadores também viram"
        search={{ tab: 'trending' }}
        excludeIds={cart.lines?.map((l) => l.nftId) ?? []}
        errorTitle="Não foi possível carregar as sugestões"
      />
    </div>
  )
}

function CartContent({ cart, lines }: { cart: ReturnType<typeof useCart>; lines: CartLine[] }) {
  const cartQuote = useCartQuote(cart.userId, lines)
  const { quote, updating } = cartQuote
  const prices = usePriceChanges(cart.userId, updating ? undefined : quote)
  const change = useChangeCart(cart.session)
  const blocked = !quote || updating || quote.issues.length > 0 || cartQuote.error !== null

  const remove = (line: CartLine) => {
    change.remove(line, () => {
      toast.success(`${line.nft?.name ?? 'Item'} saiu do carrinho.`)
      // The button that had the focus is gone.
      document.getElementById(TITLE_ID)?.focus()
    })
  }

  return (
    <div className={layoutClass}>
      <div className="min-w-0">
        <div role="status">
          {prices.changes.length ? (
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-sm border border-primary bg-surface-raised px-4 py-3">
              <div className="flex gap-2">
                <CircleAlert className="size-5 shrink-0 text-text-accent" aria-hidden="true" />
                <div>
                  <p className="mb-1 text-sm font-bold">
                    Os valores mudaram e o resumo foi atualizado
                  </p>
                  <ChangeList changes={prices.changes} />
                </div>
              </div>
              <Button size="sm" variant="outline" onClick={prices.acknowledge}>
                Entendi
              </Button>
            </div>
          ) : null}
        </div>
        <div
          aria-hidden="true"
          className={cn(
            'mb-3 border-b border-border-soft pb-2 text-base max-md:hidden',
            cartGridClass,
          )}
        >
          <span className="font-bold">NFTs</span>
          <span>Preço</span>
          <span className="font-bold">Edições</span>
          <span>Total</span>
        </div>
        <ul aria-label="Itens do carrinho" className="flex flex-col gap-5 md:gap-3">
          {lines.map((line) => (
            <CartLineRow
              key={line.key}
              line={line}
              quote={quote}
              onQuantity={(quantity, limit) => change.setQuantity(line, quantity, limit)}
              onRemove={() => remove(line)}
            />
          ))}
        </ul>
      </div>

      <section aria-labelledby="summary-title" className={panelClass}>
        <h2
          id="summary-title"
          className="mb-5 border-b border-border-soft pb-2 text-lg font-bold max-md:sr-only"
        >
          Resumo da carteira
        </h2>
        <div className="flex flex-col gap-5">
          <CouponForm
            userId={cart.userId}
            items={cartQuote.items}
            network="ethereum"
            applied={cartQuote.couponCode}
          />
          <QuoteTotals cartQuote={cartQuote} />
          {quote && quote.issues.length > 0 ? (
            <p role="alert" className="flex gap-2 text-xs font-bold text-text-coral">
              <CircleAlert className="size-4 shrink-0" aria-hidden="true" />
              Ajuste os itens indisponíveis para finalizar.
            </p>
          ) : null}
          <div className="flex flex-col items-center gap-3">
            <Button
              asChild={!blocked}
              disabled={blocked}
              className="h-14 w-full text-base font-bold max-md:rounded-full md:h-10 md:text-sm"
            >
              {blocked ? 'Conectar e finalizar' : <Link to="/pagamento">Conectar e finalizar</Link>}
            </Button>
            <Link to="/" hash="catalogo" className="py-1 text-sm text-text-accent hover:underline">
              Continuar explorando
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}

function EmptyCart() {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg bg-surface-card px-6 py-16 text-center">
      <ShoppingCart className="size-8 text-text-accent" aria-hidden="true" />
      <p className="text-lg font-bold">Seu carrinho está vazio</p>
      <p className="text-sm text-text-secondary">Escolha um NFT para começar sua coleção.</p>
      <Button asChild className="mt-2">
        <Link to="/" hash="catalogo">
          Explorar o catálogo
        </Link>
      </Button>
    </div>
  )
}

function CartSkeleton() {
  return (
    <SkeletonGroup label="Carregando o carrinho…" className={layoutClass}>
      <div className="flex flex-col gap-5 md:gap-3">
        <Skeleton className="h-7 w-full max-md:hidden" />
        {[1, 2, 3].map((i) => (
          <CartLineSkeleton key={i} />
        ))}
      </div>
      <div className={cn('flex flex-col gap-5', panelClass)}>
        <Skeleton className="h-8 w-full max-md:hidden" />
        <Skeleton className="h-[72px] w-full" />
        <Skeleton className="h-44 w-full" />
        <Skeleton className="h-14 w-full md:h-10" />
      </div>
    </SkeletonGroup>
  )
}
