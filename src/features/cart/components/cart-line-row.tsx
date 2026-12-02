import { Link } from '@tanstack/react-router'
import { CircleAlert, ImageOff, Trash2 } from 'lucide-react'

import { NftImage } from '@/features/catalog/components/nft-image'
import { QuantityStepper } from '@/features/nft/components/quantity-stepper'
import type { Quote } from '@/shared/contracts'
import { cn } from '@/shared/lib/utils'
import { formatEth } from '@/shared/money'
import { Skeleton } from '@/shared/ui/skeleton'

import { lineKey } from '../guest-cart'
import type { CartLine } from '../hooks'
import { cartGridClass } from './styles'

function issueMessage(line: CartLine, quote: Quote | undefined): string | null {
  const issue = quote?.issues.find((i) => lineKey(i) === line.key)
  if (!line.nft || issue?.kind === 'not_found') return 'Este NFT não está mais à venda. Remova-o.'
  if (!issue) return null
  if (issue.available === 0) return 'Edição esgotada. Remova o item para continuar.'
  return `Só há ${issue.available} por pedido. Reduza a quantidade.`
}

export function CartLineRow({
  line,
  quote,
  onQuantity,
  onRemove,
}: {
  line: CartLine
  quote: Quote | undefined
  onQuantity: (quantity: number, limit: number) => void
  onRemove: () => void
}) {
  const { nft } = line
  const name = nft?.name ?? 'NFT indisponível'
  const label = nft ? `${name} (${nft.editionLabel})` : name
  const price = quote?.lines.find((l) => lineKey(l) === line.key)
  const limit = nft ? Math.min(nft.available, nft.maxPerOrder) : 0
  const problem = issueMessage(line, quote)

  return (
    <li
      aria-label={label}
      className="overflow-hidden bg-surface-card max-md:rounded-2xl"
      data-testid="cart-line"
    >
      <div className={cn('relative flex gap-2.5 md:min-h-[70px]', cartGridClass)}>
        <div className="flex min-w-0 gap-2.5 max-md:contents md:gap-4">
          {nft ? (
            <NftImage
              image={nft.image}
              sizes="100px"
              className="size-[100px] shrink-0 object-cover md:size-[70px] md:rounded-sm"
            />
          ) : (
            <span className="grid size-[100px] shrink-0 place-items-center bg-surface-raised md:size-[70px]">
              <ImageOff className="size-6 text-tan" aria-hidden="true" />
            </span>
          )}
          <div className="flex min-w-0 flex-1 flex-col justify-center max-md:gap-1 max-md:py-2">
            <p className="text-sm font-bold max-md:pr-8 md:text-base">
              <Link
                to="/nft/$nftId"
                params={{ nftId: line.nftId }}
                className="hover:text-text-accent"
              >
                {name}
              </Link>
            </p>
            {nft ? (
              <p className="text-xs leading-5 text-tan md:text-sm md:leading-5">
                <span className="block max-md:hidden">ID do token: {nft.tokenId}</span>
                Edição: {nft.editionLabel}
              </p>
            ) : null}
            <div className="text-lg font-bold text-text-accent md:hidden">
              {price ? formatEth(price.lineTotal) : <Skeleton className="h-6 w-24" />}
            </div>
          </div>
        </div>
        <div className="text-base font-bold text-text-secondary max-md:hidden">
          <span className="sr-only">Preço: </span>
          {price ? formatEth(price.unitPrice) : <Skeleton className="h-5 w-20" />}
        </div>
        <div className="flex shrink-0 items-center max-md:absolute max-md:right-2 max-md:bottom-2">
          <QuantityStepper
            label={`Quantidade de ${label}`}
            size="sm"
            value={line.quantity}
            max={limit}
            onChange={(quantity) => onQuantity(quantity, limit)}
          />
        </div>
        <div className="text-base font-bold text-text-accent max-md:hidden">
          <span className="sr-only">Total: </span>
          {price ? formatEth(price.lineTotal) : <Skeleton className="h-5 w-20" />}
        </div>
        <button
          type="button"
          aria-label={`Remover ${label}`}
          onClick={onRemove}
          className="grid size-8 cursor-pointer place-items-center rounded-full text-tan transition-colors hover:text-text-accent max-md:absolute max-md:top-1 max-md:right-2 md:size-10"
        >
          <Trash2 className="size-5" aria-hidden="true" />
        </button>
      </div>
      {problem ? (
        <p className="flex items-center gap-2 border-t border-border px-3 py-2 text-xs font-bold text-text-coral">
          <CircleAlert className="size-4 shrink-0" aria-hidden="true" />
          {problem}
        </p>
      ) : null}
    </li>
  )
}

export function CartLineSkeleton() {
  return (
    <div className="flex gap-2.5 overflow-hidden bg-surface-card max-md:rounded-2xl md:gap-4">
      <Skeleton className="size-[100px] shrink-0 rounded-none md:size-[70px]" />
      <div className="flex flex-1 flex-col justify-center gap-2 pr-3">
        <Skeleton className="h-5 w-40 max-w-full" />
        <Skeleton className="h-4 w-28 max-w-full" />
        <Skeleton className="h-5 w-20 md:hidden" />
      </div>
    </div>
  )
}
