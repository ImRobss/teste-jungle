import { useQuery } from '@tanstack/react-query'
import { Link, Navigate } from '@tanstack/react-router'
import { RotateCw, ShoppingCart, Wallet as WalletIcon, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { useCart } from '@/features/cart/hooks'
import { useAttempt, type Attempt } from '@/features/orders/attempt'
import { walletsQuery } from '@/features/wallets/api'
import { PageHeader } from '@/shared/layout/page-header'
import type { Session } from '@/shared/session'
import { Button } from '@/shared/ui/button'
import { ErrorState } from '@/shared/ui/error-state'
import { FormAlert } from '@/shared/ui/form-field'
import { Skeleton, SkeletonGroup } from '@/shared/ui/skeleton'

import { connectionQuery } from '../connection'
import { useSubmitOrder, type SubmitOrder } from '../submit'
import { CheckoutForm } from './checkout-form'

const TITLE_ID = 'checkout-title'

export function CheckoutPage({ session }: { session: Session }) {
  const attempt = useAttempt(session.user.id)
  // Above the form: the answer of a request must survive the form leaving the screen.
  const order = useSubmitOrder(session)

  if (attempt?.orderId) {
    return <Navigate to="/pedido/$orderId" params={{ orderId: attempt.orderId }} replace />
  }
  return (
    <section aria-labelledby={TITLE_ID} className="container-page py-6">
      <PageHeader title="Pagamento com carteira" current="Pagamento" titleId={TITLE_ID} />
      {attempt && !order.sending ? (
        <ResumePanel attempt={attempt} order={order} />
      ) : (
        <Content session={session} order={order} />
      )}
    </section>
  )
}

/** The answer never came: only the same attempt can tell whether the order exists. */
function ResumePanel({ attempt, order }: { attempt: Attempt; order: SubmitOrder }) {
  return (
    <Panel icon={RotateCw} title="Seu envio não teve resposta">
      <p className="max-w-md text-sm text-text-secondary">
        O pedido pode já ter sido criado. Verifique para continuar de onde parou: a mesma compra não
        é feita duas vezes.
      </p>
      <FormAlert message={order.error?.message} />
      <Button onClick={() => void order.resume(attempt)} className="mt-2 font-bold">
        Verificar pedido
      </Button>
      {/* No discard: an order may exist. The attempt is kept, and browsing goes on. */}
      {order.error ? (
        <Button asChild variant="outline">
          <Link to="/carrinho">Voltar ao carrinho e verificar depois</Link>
        </Button>
      ) : null}
    </Panel>
  )
}

function Content({ session, order }: { session: Session; order: SubmitOrder }) {
  const cart = useCart()
  const wallets = useQuery(walletsQuery(session.user.id))
  const connection = useQuery(connectionQuery(session.user.id))

  if (!cart.lines || !wallets.data || !connection.data) {
    const error = cart.error ?? wallets.error ?? connection.error
    if (!error) return <CheckoutSkeleton />
    return (
      <ErrorState
        title="Não foi possível abrir o pagamento"
        message={error.message}
        onRetry={() => {
          if (!cart.lines) cart.retry()
          if (!wallets.data) void wallets.refetch()
          if (!connection.data) void connection.refetch()
        }}
        retrying={cart.retrying || wallets.isFetching || connection.isFetching}
      />
    )
  }
  if (cart.lines.length === 0) {
    return (
      <Panel icon={ShoppingCart} title="Seu carrinho está vazio">
        <Button asChild className="mt-2">
          <Link to="/" hash="catalogo">
            Explorar o catálogo
          </Link>
        </Button>
      </Panel>
    )
  }
  const [first, ...rest] = wallets.data.items
  if (!first) {
    return (
      <Panel icon={WalletIcon} title="Você ainda não tem uma carteira">
        <p className="text-sm text-text-secondary">
          Cadastre sua carteira principal e volte para concluir a compra.
        </p>
        <Button asChild className="mt-2">
          <Link to="/carteiras">Cadastrar carteira</Link>
        </Button>
      </Panel>
    )
  }
  return (
    <CheckoutForm
      session={session}
      lines={cart.lines}
      wallets={[first, ...rest]}
      connection={connection.data.connection}
      order={order}
    />
  )
}

function Panel({
  icon: Icon,
  title,
  children,
}: {
  icon: LucideIcon
  title: string
  children: ReactNode
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg bg-surface-card px-6 py-16 text-center">
      <Icon className="size-8 text-text-accent" aria-hidden="true" />
      <h2 className="text-lg font-bold">{title}</h2>
      {children}
    </div>
  )
}

function CheckoutSkeleton() {
  return (
    <SkeletonGroup
      label="Carregando o pagamento…"
      className="grid gap-8 pt-4 lg:grid-cols-[minmax(0,1fr)_405px]"
    >
      <div className="grid content-start gap-x-6 gap-y-6 md:grid-cols-2">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i}>
            <Skeleton className="mb-2 h-6 w-40" />
            <Skeleton className="h-10 w-full rounded-sm" />
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-3">
        <Skeleton className="h-6 w-28" />
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-[70px] w-full" />
        ))}
        <Skeleton className="h-44 w-full" />
        <Skeleton className="h-11 w-full" />
      </div>
    </SkeletonGroup>
  )
}
