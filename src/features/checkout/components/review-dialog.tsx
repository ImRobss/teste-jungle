import { CircleAlert } from 'lucide-react'

import { ChangeList } from '@/features/cart/components/change-list'
import { QuoteTotals } from '@/features/cart/components/quote-totals'
import type { CartQuote } from '@/features/cart/hooks'
import type { QuoteChange } from '@/features/cart/quote-diff'
import { NETWORK_LABELS, WALLET_TYPE_LABELS, type Wallet } from '@/shared/contracts'
import { ensName } from '@/shared/lib/ens'
import { shortHash } from '@/shared/lib/short-hash'
import { formatEth } from '@/shared/money'
import { Button } from '@/shared/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/shared/ui/dialog'
import { FormAlert } from '@/shared/ui/form-field'

import type { CheckoutValues } from '../schema'

/** Last look before sending. A quote that changed has to be accepted before it can be bought. */
export function ReviewDialog({
  values,
  wallet,
  cartQuote,
  changes,
  connected,
  sending,
  error,
  onAccept,
  onConfirm,
  onClose,
  returnFocus,
}: {
  values: CheckoutValues
  wallet: Wallet
  cartQuote: CartQuote
  changes: readonly QuoteChange[]
  connected: boolean
  sending: boolean
  error: string | undefined
  onAccept: () => void
  onConfirm: () => void
  onClose: () => void
  returnFocus: () => void
}) {
  const { quote, updating } = cartQuote
  const hasIssues = (quote?.issues.length ?? 0) > 0
  const changed = changes.length > 0
  const facts = [
    ['Colecionador', `${values.displayName} (${values.username})`],
    ['E-mail', values.email],
    ['Nome ENS', ensName(values.ensName)],
    ['Carteira', `${wallet.nickname} · ${shortHash(wallet.address)}`],
    ['Conexão', `${WALLET_TYPE_LABELS[values.type]} na ${NETWORK_LABELS[values.network]}`],
    ...(values.note ? [['Observação', values.note]] : []),
  ]

  return (
    <Dialog open onOpenChange={(open) => !open && !sending && onClose()}>
      <DialogContent
        className="max-w-xl"
        // There is no trigger: the dialog opens after the form is validated.
        onCloseAutoFocus={(e) => {
          e.preventDefault()
          returnFocus()
        }}
      >
        <DialogTitle className="pr-10 text-h3 font-bold">Revisar compra</DialogTitle>
        <DialogDescription className="mt-1 mb-4 text-sm text-text-secondary">
          Confira os dados. A compra só é enviada depois da sua confirmação.
        </DialogDescription>

        <div role="status">
          {changed ? (
            <div className="mb-4 flex gap-2 rounded-sm border border-primary bg-surface-raised px-4 py-3">
              <CircleAlert className="size-5 shrink-0 text-text-accent" aria-hidden="true" />
              <div>
                <p className="mb-1 text-sm font-bold">
                  A cotação mudou. Aceite os novos valores para continuar.
                </p>
                <ChangeList changes={changes} />
              </div>
            </div>
          ) : null}
        </div>

        <dl className="mb-4 flex flex-col gap-2 border-b border-border-soft pb-4 text-sm">
          {facts.map(([term, value]) => (
            <div key={term} className="flex flex-wrap justify-between gap-x-4">
              <dt className="text-text-secondary">{term}</dt>
              <dd className="min-w-0 break-words">{value}</dd>
            </div>
          ))}
        </dl>
        <ul
          aria-label="Itens da compra"
          className="mb-4 flex flex-col gap-2 border-b border-border-soft pb-4 text-sm"
        >
          {quote?.lines.map((l) => (
            <li key={`${l.nftId}:${l.editionId}`} className="flex justify-between gap-4">
              <span>
                {l.name} ({l.editionLabel}) ×{l.quantity}
              </span>
              <span className="shrink-0 font-bold text-text-accent">{formatEth(l.lineTotal)}</span>
            </li>
          ))}
        </ul>
        <QuoteTotals cartQuote={cartQuote} />

        <div className="mt-5 flex flex-col gap-3">
          <FormAlert
            message={
              error ??
              (connected ? undefined : 'A carteira não está conectada. Volte e conecte de novo.')
            }
          />
          {hasIssues ? (
            <FormAlert message="Há itens indisponíveis. Ajuste o carrinho para continuar." />
          ) : null}
          <div className="flex flex-wrap gap-3">
            {changed ? (
              <Button
                onClick={onAccept}
                disabled={updating || sending || hasIssues}
                className="h-12 flex-1 font-bold"
              >
                {updating ? 'Atualizando…' : 'Aceitar novos valores'}
              </Button>
            ) : (
              <Button
                onClick={onConfirm}
                disabled={sending || updating || hasIssues || !connected}
                className="h-12 flex-1 font-bold"
              >
                {sending ? 'Enviando…' : 'Confirmar compra'}
              </Button>
            )}
            <Button variant="outline" onClick={onClose} disabled={sending} className="h-12">
              Voltar
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
