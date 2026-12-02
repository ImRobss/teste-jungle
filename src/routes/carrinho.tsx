import { createFileRoute } from '@tanstack/react-router'

import { PagePlaceholder } from '@/shared/layout/page-placeholder'

export const Route = createFileRoute('/carrinho')({
  head: () => ({ meta: [{ title: 'Carrinho de NFTs · Kurio' }] }),
  component: () => <PagePlaceholder title="Carrinho de NFTs" phase="fase 5" />,
})
