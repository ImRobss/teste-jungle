import { useQuery } from '@tanstack/react-query'
import { createFileRoute, Link, redirect, useRouter } from '@tanstack/react-router'
import { Heart } from 'lucide-react'
import { useEffect } from 'react'

import { NftCard, nftGridClass } from '@/features/catalog/components/nft-card'
import { NftGridSkeleton } from '@/features/catalog/components/nft-card-skeleton'
import { favoritesQuery } from '@/features/favorites/api'
import { sessionQuery, useSession } from '@/shared/session'
import { Button } from '@/shared/ui/button'
import { ErrorState } from '@/shared/ui/error-state'

export const Route = createFileRoute('/favoritos')({
  beforeLoad: async ({ context: { queryClient }, location }) => {
    const session = await queryClient.query({ ...sessionQuery(), staleTime: 'static' })
    if (!session) redirect({ to: '/login', search: { redirect: location.href }, throw: true })
  },
  head: () => ({ meta: [{ title: 'Favoritos · Kurio' }] }),
  component: FavoritesPage,
})

function FavoritesPage() {
  const { session, status } = useSession()
  const router = useRouter()
  const ended = status === 'ready' && session === null
  // The session ended while the page was open: run the guard (`beforeLoad`) again.
  useEffect(() => {
    if (ended) void router.invalidate()
  }, [ended, router])
  if (!session) return null
  return (
    <section className="container-page py-8 lg:py-12" aria-labelledby="page-title">
      <h1 id="page-title" className="mb-6 text-h1 font-bold">
        Favoritos
      </h1>
      <FavoritesGrid userId={session.user.id} />
    </section>
  )
}

function FavoritesGrid({ userId }: { userId: string }) {
  const favorites = useQuery(favoritesQuery(userId))
  if (!favorites.data) {
    if (!favorites.isError) return <NftGridSkeleton count={6} label="Carregando favoritos…" />
    return (
      <ErrorState
        title="Não foi possível carregar seus favoritos"
        message={favorites.error.message}
        onRetry={() => void favorites.refetch()}
        retrying={favorites.isFetching}
      />
    )
  }
  if (favorites.data.items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg bg-surface-card px-6 py-16 text-center">
        <Heart className="size-8 text-text-accent" aria-hidden="true" />
        <p className="text-lg font-bold">Você ainda não tem favoritos</p>
        <p className="text-sm text-text-secondary">
          Toque no coração de um NFT para guardá-lo aqui.
        </p>
        <Button asChild className="mt-2">
          <Link to="/" hash="catalogo">
            Explorar o catálogo
          </Link>
        </Button>
      </div>
    )
  }
  return (
    <div className={nftGridClass}>
      {favorites.data.items.map((nft) => (
        <NftCard key={nft.id} nft={nft} />
      ))}
    </div>
  )
}
