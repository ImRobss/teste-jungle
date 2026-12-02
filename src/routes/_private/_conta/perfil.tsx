import { createFileRoute } from '@tanstack/react-router'

import { ProfilePage } from '@/features/profile/components/profile-page'

export const Route = createFileRoute('/_private/_conta/perfil')({
  head: () => ({ meta: [{ title: 'Perfil do colecionador · Kurio' }] }),
  component: ProfilePage,
})
