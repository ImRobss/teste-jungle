import { Link } from '@tanstack/react-router'
import { CircleAlert, ImageOff } from 'lucide-react'
import { useState } from 'react'

import { CouponForm } from '@/features/cart/components/coupon-form'
import { QuoteTotals } from '@/features/cart/components/quote-totals'
import { lineKey } from '@/features/cart/guest-cart'
import type { CartLine, CartQuote } from '@/features/cart/hooks'
import { NftImage } from '@/features/catalog/components/nft-image'
import type { Network } from '@/shared/contracts'
import { formatEth } from '@/shared/money'
import { Skeleton } from '@/shared/ui/skeleton'

/** "Seus NFTs": items, coupon and totals of the order. */
export function CheckoutSummary({
  userId,
  lines,
  network,
  cartQuote,
}: {
  userId: string
  lines: CartLine[]
  network: Network
  cartQuote: CartQuote
}) {
  const { quote, couponCode, items } = cartQuote
  const [couponOpen, setCouponOpen] = useState(false)
  return (
    <section aria-labelledby="checkout-items">
      <h2 id="checkout-items" className="mb-2 text-base font-bold">
        Seus NFTs
      </h2>
      <div
        aria-hidden="true"
        className="mb-3 flex justify-between border-b border-border-soft pb-2 text-base"
      >
        <span className="font-bold">NFTs</span>
        <span>Subtotal</span>
      </div>
      <ul aria-label="Itens do pedido" className="mb-3 flex flex-col gap-3">
        {lines.map((line) => {
          const price = quote?.lines.find((l) => lineKey(l) === line.key)
          return (
            <li key={line.key} className="flex items-center gap-2 bg-surface-card pr-3">
              {line.nft ? (
                <NftImage
                  image={line.nft.image}
                  sizes="70px"
                  className="size-[70px] shrink-0 rounded-md object-cover"
                />
              ) : (
                <span className="grid size-[70px] shrink-0 place-items-center bg-surface-raised">
                  <ImageOff className="size-5 text-tan" aria-hidden="true" />
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold sm:text-base">
                  {line.nft?.name ?? 'NFT indisponível'}
                </p>
                <p className="text-xs leading-5 text-tan">
                  {line.nft ? (
                    <>
                      <span className="block">ID do token: {line.nft.tokenId}</span>
                      Edição: {line.nft.editionLabel}
                    </>
                  ) : null}
                </p>
              </div>
              <span className="shrink-0 text-sm text-text-secondary">(x {line.quantity})</span>
              <div className="min-w-[84px] shrink-0 text-right text-base font-bold text-text-accent">
                {price ? formatEth(price.lineTotal) : <Skeleton className="h-5 w-20" />}
              </div>
            </li>
          )
        })}
      </ul>
      <div className="mb-4">
        {couponCode || couponOpen ? (
          <CouponForm userId={userId} items={items} network={network} applied={couponCode} />
        ) : (
          <p className="text-center text-sm">
            Tem um código promocional?{' '}
            <button
              type="button"
              onClick={() => setCouponOpen(true)}
              className="cursor-pointer text-text-accent underline-offset-4 hover:underline"
            >
              Aplique aqui
            </button>
          </p>
        )}
      </div>
      <QuoteTotals cartQuote={cartQuote} />
      {quote && quote.issues.length > 0 ? (
        <p role="alert" className="mt-3 flex gap-2 text-xs font-bold text-text-coral">
          <CircleAlert className="size-4 shrink-0" aria-hidden="true" />
          <span>
            Há itens indisponíveis.{' '}
            <Link to="/carrinho" className="underline">
              Ajuste o carrinho
            </Link>{' '}
            para continuar.
          </span>
        </p>
      ) : null}
    </section>
  )
}
