import { useQuery } from '@tanstack/react-query'

import { useSession, type Session } from '@/shared/session'
import { ErrorState } from '@/shared/ui/error-state'
import { Skeleton, SkeletonGroup } from '@/shared/ui/skeleton'

import { walletsQuery } from '../api'
import { PrimaryWallet, SecondaryWallet } from './wallet-section'

export function WalletsPage() {
  const { session } = useSession()
  if (!session) return null
  return (
    <div className="min-w-0">
      <h1 className="sr-only">Carteiras</h1>
      <WalletsContent session={session} />
    </div>
  )
}

function WalletsContent({ session }: { session: Session }) {
  const wallets = useQuery(walletsQuery(session.user.id))
  if (!wallets.data) {
    if (!wallets.isError) return <WalletsSkeleton />
    return (
      <ErrorState
        title="Não foi possível carregar suas carteiras"
        message={wallets.error.message}
        onRetry={() => void wallets.refetch()}
        retrying={wallets.isFetching}
      />
    )
  }
  const primary = wallets.data.items.find((w) => w.role === 'primary')
  const secondary = wallets.data.items.find((w) => w.role === 'secondary')
  return (
    <div className="flex flex-col gap-8">
      <PrimaryWallet session={session} wallet={primary} updating={wallets.isFetching} />
      <SecondaryWallet session={session} wallet={secondary} primary={primary} />
    </div>
  )
}

function WalletsSkeleton() {
  return (
    <SkeletonGroup label="Carregando carteiras…">
      <Skeleton className="h-6 w-48" />
      <Skeleton className="mt-1 mb-8 h-5 w-full max-w-xl" />
      <div className="grid gap-x-7 gap-y-6 md:grid-cols-2">
        {Array.from({ length: 10 }, (_, i) => (
          <div key={i}>
            <Skeleton className="mb-2 h-6 w-40" />
            <Skeleton className="h-10 w-full rounded-sm" />
          </div>
        ))}
      </div>
      <Skeleton className="mt-8 h-10 w-[160px] rounded-sm" />
      <Skeleton className="mt-8 h-6 w-52" />
      <Skeleton className="mt-1 h-5 w-full max-w-md" />
    </SkeletonGroup>
  )
}
