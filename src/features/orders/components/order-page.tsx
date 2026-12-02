import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { CircleX, LoaderCircle, MailOpen, X } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'

import { NftImage } from '@/features/catalog/components/nft-image'
import { ApiRequestError } from '@/shared/api'
import {
  NETWORK_LABELS,
  WALLET_TYPE_LABELS,
  type Network,
  type Order,
  type OrderSnapshot,
} from '@/shared/contracts'
import { shortHash } from '@/shared/lib/short-hash'
import { formatEth, isZero } from '@/shared/money'
import type { Session } from '@/shared/session'
import { Button } from '@/shared/ui/button'
import { ErrorState } from '@/shared/ui/error-state'
import { Skeleton, SkeletonGroup } from '@/shared/ui/skeleton'

import { orderQuery } from '../api'
import { finishOrder, readAttempt, writeAttempt } from '../attempt'

const EXPLORER_LABELS: Record<Network, string> = {
  ethereum: 'Etherscan',
  polygon: 'Polygonscan',
  solana: 'Solscan',
}

const dateFormat = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})

export function OrderPage({ session, orderId }: { session: Session; orderId: string }) {
  const qc = useQueryClient()
  const userId = session.user.id
  const query = useQuery(orderQuery(userId, orderId))
  const status = query.data?.status
  const missing = query.error instanceof ApiRequestError && query.error.status === 404

  useEffect(() => {
    if (status === 'confirmed' || status === 'rejected') finishOrder(qc, userId, orderId, status)
  }, [qc, userId, orderId, status])
  useEffect(() => {
    // Nothing left to recover.
    if (missing && readAttempt(userId)?.orderId === orderId) writeAttempt(userId, null)
  }, [missing, userId, orderId])

  return (
    <div className="container-page flex justify-center py-10 max-md:px-4 lg:py-24">
      <div className="w-full max-w-[578px]">
        {query.data && !missing ? (
          <OrderCard order={query.data} />
        ) : missing ? (
          <NotFound />
        ) : query.isError ? (
          <ErrorState
            title="Não foi possível carregar o pedido"
            message={query.error.message}
            onRetry={() => void query.refetch()}
            retrying={query.isFetching}
          />
        ) : (
          <OrderSkeleton />
        )}
      </div>
    </div>
  )
}

function OrderCard({ order }: { order: Order }) {
  return (
    <article
      aria-labelledby="order-title"
      className="relative border-b-[10px] border-primary bg-surface-card"
    >
      <Link
        to="/"
        aria-label="Fechar e voltar ao início"
        className="absolute top-2 right-2 grid size-10 place-items-center text-text-accent hover:text-text-primary"
      >
        <X className="size-5" aria-hidden="true" />
      </Link>
      <div role="status" className="border-b border-primary px-6 py-6 text-center">
        <StatusHeader order={order} />
      </div>
      {order.status === 'confirmed' ? <Receipt order={order} /> : <Unfinished order={order} />}
    </article>
  )
}

function StatusHeader({ order }: { order: Order }) {
  if (order.status === 'confirmed') {
    return (
      <Header
        icon={<MailOpen strokeWidth={1.25} className="size-20" aria-hidden="true" />}
        title="Seus NFTs agora estão na sua carteira"
      />
    )
  }
  if (order.status === 'rejected') {
    return (
      <Header
        icon={<CircleX strokeWidth={1.25} className="size-20" aria-hidden="true" />}
        title="Pagamento recusado"
      >
        {order.rejectionReason ?? 'A compra não foi concluída.'} Seus itens continuam no carrinho.
      </Header>
    )
  }
  return (
    <Header
      icon={
        <LoaderCircle
          strokeWidth={1.25}
          className="size-20 animate-spin motion-reduce:animate-none"
          aria-hidden="true"
        />
      }
      title="Pagamento em processamento"
    >
      Aguardando a confirmação da rede. Você pode sair desta página: o pedido continua.
    </Header>
  )
}

function Header({
  icon,
  title,
  children,
}: {
  icon: ReactNode
  title: string
  children?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center gap-4 text-primary">
      {icon}
      <h1 id="order-title" className="text-base font-bold text-text-secondary">
        {title}
      </h1>
      {children ? <p className="max-w-md text-sm text-text-secondary">{children}</p> : null}
    </div>
  )
}

function Unfinished({ order }: { order: Order }) {
  return (
    <div className="px-6 py-6 sm:px-11">
      <p className="mb-3 text-xs break-all text-tan">Pedido {order.id}</p>
      <Lines snapshot={order.snapshot} title="Itens do pedido" />
      {order.status === 'rejected' ? (
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button asChild className="font-bold">
            <Link to="/pagamento">Tentar de novo</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/carrinho">Voltar ao carrinho</Link>
          </Button>
        </div>
      ) : null}
    </div>
  )
}

/** Only for confirmed orders, and only from the order snapshot: the catalog may have changed. */
function Receipt({ order }: { order: Order }) {
  const { snapshot } = order
  const network = NETWORK_LABELS[snapshot.network]
  const facts = [
    ['ID da transação', order.txHash ? shortHash(order.txHash) : '—'],
    ['Data', dateFormat.format(new Date(order.updatedAt)).replaceAll('.', '')],
    ['Total', formatEth(snapshot.total)],
    ['Carteira', WALLET_TYPE_LABELS[snapshot.wallet.type]],
  ]
  return (
    <>
      <dl className="grid grid-cols-2 gap-y-4 border-b border-primary px-6 py-4 text-sm text-text-secondary sm:flex sm:justify-between sm:px-9">
        {facts.map(([term, value]) => (
          <div
            key={term}
            className="sm:border-r sm:border-primary sm:pr-4 sm:last:border-0 sm:last:pr-0"
          >
            <dt className="font-bold">{term}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <div className="px-6 py-6 sm:px-11">
        <Lines snapshot={snapshot} title="Detalhes da transação" />
        <p className="mt-4 text-center text-sm leading-6 text-text-secondary">
          Transação confirmada na {network}. A propriedade foi transferida para sua carteira
          conectada e registrada na rede.
        </p>
        {order.explorerUrl ? (
          <div className="mt-4 flex flex-col items-center gap-2 pb-4">
            <Button asChild className="h-12 text-base font-bold">
              <a href={order.explorerUrl} target="_blank" rel="noreferrer">
                Ver no {EXPLORER_LABELS[snapshot.network]}
                <span className="sr-only"> (abre em nova aba)</span>
              </a>
            </Button>
            <p className="text-center text-xs text-tan">
              Transação simulada: o explorador não vai encontrá-la.
            </p>
          </div>
        ) : null}
      </div>
    </>
  )
}

function Lines({ snapshot, title }: { snapshot: OrderSnapshot; title: string }) {
  return (
    <>
      <h2 className="mb-2 text-sm font-bold">{title}</h2>
      <div
        aria-hidden="true"
        className="mb-3 grid grid-cols-[minmax(0,1fr)_72px_96px] gap-2 border-b border-border-soft pb-2 text-base max-sm:grid-cols-[minmax(0,1fr)_88px]"
      >
        <span className="font-bold">NFTs</span>
        <span className="font-bold max-sm:hidden">Edições</span>
        <span className="text-right">Subtotal</span>
      </div>
      <ul aria-label={title} className="flex flex-col gap-3">
        {snapshot.lines.map((l) => (
          <li
            key={`${l.nftId}:${l.editionId}`}
            className="grid grid-cols-[minmax(0,1fr)_72px_96px] items-center gap-2 max-sm:grid-cols-[minmax(0,1fr)_88px]"
          >
            <div className="flex min-w-0 items-center gap-3">
              <NftImage
                image={l.image}
                sizes="70px"
                className="size-[70px] shrink-0 rounded-md object-cover max-sm:size-14"
              />
              <div className="min-w-0">
                <p className="text-sm font-bold sm:text-base">{l.name}</p>
                <p className="text-xs leading-5 text-tan">
                  ID do token: {l.tokenId} · {l.editionLabel}
                </p>
                <p className="text-sm text-text-secondary sm:hidden">(x {l.quantity})</p>
              </div>
            </div>
            <p className="text-sm text-text-secondary max-sm:hidden">
              <span className="sr-only">Quantidade: </span>(x {l.quantity})
            </p>
            <p className="text-right text-base font-bold text-text-accent sm:text-lg">
              {formatEth(l.lineTotal)}
            </p>
          </li>
        ))}
      </ul>
      <dl className="mt-4 ml-auto flex max-w-[322px] flex-col gap-2 text-sm">
        {isZero(snapshot.discount) ? null : (
          <>
            <Row term="Subtotal" value={formatEth(snapshot.subtotal)} />
            <Row
              term={`Desconto${snapshot.couponCode ? ` (${snapshot.couponCode})` : ''}`}
              value={`(-) ${formatEth(snapshot.discount)}`}
            />
          </>
        )}
        <Row term="Taxa de rede" value={formatEth(snapshot.networkFee)} />
        <div className="flex items-baseline justify-between gap-4 font-bold">
          <dt>Total</dt>
          <dd className="text-lg text-text-accent" data-testid="order-total">
            {formatEth(snapshot.total)}
          </dd>
        </div>
      </dl>
      <hr className="mt-2 border-border-soft" />
    </>
  )
}

function Row({ term, value }: { term: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt>{term}</dt>
      <dd className="text-base">{value}</dd>
    </div>
  )
}

function NotFound() {
  return (
    <div className="flex flex-col items-center gap-4 bg-surface-card px-6 py-16 text-center">
      <h1 className="text-h2 font-bold">Pedido não encontrado</h1>
      <p className="text-sm text-text-secondary">Este pedido não existe ou não é da sua conta.</p>
      <Button asChild>
        <Link to="/">Voltar ao início</Link>
      </Button>
    </div>
  )
}

function OrderSkeleton() {
  return (
    <SkeletonGroup
      label="Carregando o pedido…"
      className="flex flex-col gap-4 border-b-[10px] border-primary bg-surface-card px-6 py-6 sm:px-11"
    >
      <Skeleton shape="circle" className="size-20 self-center" />
      <Skeleton className="h-5 w-72 max-w-full self-center" />
      <Skeleton className="h-12 w-full" />
      {[1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-[70px] w-full" />
      ))}
      <Skeleton className="h-16 w-full" />
    </SkeletonGroup>
  )
}
