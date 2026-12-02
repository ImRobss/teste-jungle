import { createFileRoute } from '@tanstack/react-router'

import { PagePlaceholder } from '@/shared/layout/page-placeholder'

export const Route = createFileRoute('/carteiras')({
  head: () => ({ meta: [{ title: 'Carteiras · Kurio' }] }),
  component: () => <PagePlaceholder title="Carteiras" phase="fase 7" />,
})
