import type { Quote } from '@/shared/contracts'
import { cn } from '@/shared/lib/utils'
import { formatEth, isZero } from '@/shared/money'
import { ErrorState } from '@/shared/ui/error-state'
import { Skeleton, SkeletonGroup } from '@/shared/ui/skeleton'

import type { CartQuote } from '../hooks'

const rowClass = 'flex items-baseline justify-between gap-4'

/** Subtotal, discount, network fee and total: exactly what the API quoted. */
export function QuoteTotals({ cartQuote }: { cartQuote: CartQuote }) {
  const { quote, updating, error, refetch } = cartQuote
  if (quote) return <Totals quote={quote} updating={updating} />
  if (error) {
    return (
      <ErrorState
        title="Não foi possível calcular o resumo"
        message={error.message}
        onRetry={() => void refetch()}
        retrying={updating}
      />
    )
  }
  return (
    <SkeletonGroup label="Calculando o resumo…" className="flex flex-col gap-3">
      {['w-24', 'w-44', 'w-28'].map((width) => (
        <div key={width} className={rowClass}>
          <Skeleton className={cn('h-6', width)} />
          <Skeleton className="h-6 w-24" />
        </div>
      ))}
      <Skeleton className="-mt-3 h-4 w-24 self-end" />
      <div className={cn(rowClass, 'mt-2')}>
        <Skeleton className="h-6 w-16" />
        <Skeleton className="h-6 w-28" />
      </div>
    </SkeletonGroup>
  )
}

function Totals({ quote, updating }: { quote: Quote; updating: boolean }) {
  return (
    <div
      aria-busy={updating}
      data-testid="quote-totals"
      className={cn('transition-opacity', updating && 'opacity-60')}
    >
      <dl className="flex flex-col gap-3 text-sm leading-6">
        <div className={rowClass}>
          <dt>Subtotal</dt>
          <dd className="text-lg">{formatEth(quote.subtotal)}</dd>
        </div>
        <div className={rowClass}>
          <dt>Desconto do lançamento</dt>
          <dd>{isZero(quote.discount) ? '(-) 00.00' : `(-) ${formatEth(quote.discount)}`}</dd>
        </div>
        <div className={rowClass}>
          <dt>Taxa de rede</dt>
          <dd className="text-right">
            <span className="text-lg">{formatEth(quote.networkFee)}</span>
            <span className="block text-xs text-text-accent">Taxa estimada</span>
          </dd>
        </div>
        <div className={cn(rowClass, 'mt-2 font-bold')}>
          <dt className="text-base">Total</dt>
          <dd className="text-lg text-text-accent" data-testid="quote-total">
            {formatEth(quote.total)}
          </dd>
        </div>
      </dl>
      <p role="status" className="sr-only">
        {updating ? 'Atualizando os valores…' : `Total: ${formatEth(quote.total)}`}
      </p>
    </div>
  )
}
