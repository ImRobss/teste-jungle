import { useQuery } from '@tanstack/react-query'

import { useSession, type Session } from '@/shared/session'
import { ErrorState } from '@/shared/ui/error-state'
import { Skeleton, SkeletonGroup } from '@/shared/ui/skeleton'

import { profileQuery } from '../api'
import { ProfileForm } from './profile-form'

export function ProfilePage() {
  const { session } = useSession()
  if (!session) return null
  return (
    <section aria-labelledby="page-title" className="min-w-0">
      <ProfileContent session={session} />
    </section>
  )
}

function ProfileContent({ session }: { session: Session }) {
  const profile = useQuery(profileQuery(session.user.id))
  return (
    <>
      <div className="mb-8 flex items-center justify-between gap-4">
        <h1 id="page-title" className="text-base font-bold">
          Perfil do colecionador
        </h1>
        {profile.data && profile.isFetching ? (
          <span className="text-xs text-text-secondary">Atualizando…</span>
        ) : null}
      </div>
      {profile.data ? (
        <ProfileForm session={session} profile={profile.data} />
      ) : profile.isError ? (
        <ErrorState
          title="Não foi possível carregar seu perfil"
          message={profile.error.message}
          onRetry={() => void profile.refetch()}
          retrying={profile.isFetching}
        />
      ) : (
        <ProfileSkeleton />
      )}
    </>
  )
}

function FieldSkeletons({ count }: { count: number }) {
  return Array.from({ length: count }, (_, i) => (
    <div key={i}>
      <Skeleton className="mb-2 h-6 w-40" />
      <Skeleton className="h-10 w-full rounded-sm" />
    </div>
  ))
}

function ProfileSkeleton() {
  return (
    <SkeletonGroup label="Carregando perfil…">
      <div className="grid gap-x-7 gap-y-7 md:grid-cols-2">
        <FieldSkeletons count={5} />
        <div>
          <Skeleton className="mb-2 h-6 w-20" />
          <Skeleton className="h-[50px] w-64 rounded-full" />
        </div>
      </div>
      <div className="mt-9 flex flex-col gap-6 md:max-w-[calc(50%-14px)]">
        <Skeleton className="h-5 w-36" />
        <FieldSkeletons count={3} />
        <Skeleton className="h-10 w-[131px] rounded-sm" />
      </div>
    </SkeletonGroup>
  )
}
