import { createFileRoute } from '@tanstack/react-router'

import { PagePlaceholder } from '@/shared/layout/page-placeholder'

export const Route = createFileRoute('/favoritos')({
  head: () => ({ meta: [{ title: 'Favoritos · Kurio' }] }),
  component: () => <PagePlaceholder title="Favoritos" phase="fase 4" />,
})
