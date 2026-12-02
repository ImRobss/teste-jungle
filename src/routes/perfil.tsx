import { createFileRoute } from '@tanstack/react-router'

import { PagePlaceholder } from '@/shared/layout/page-placeholder'

export const Route = createFileRoute('/perfil')({
  head: () => ({ meta: [{ title: 'Perfil do colecionador · Kurio' }] }),
  component: () => <PagePlaceholder title="Perfil do colecionador" phase="fase 7" />,
})
