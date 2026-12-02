import { createFileRoute } from '@tanstack/react-router'

import { PagePlaceholder } from '@/shared/layout/page-placeholder'

export const Route = createFileRoute('/nft/$nftId')({
  head: () => ({ meta: [{ title: 'Detalhes do NFT · Kurio' }] }),
  component: NftDetailPage,
})

function NftDetailPage() {
  const { nftId } = Route.useParams()
  return <PagePlaceholder title={`NFT ${nftId}`} phase="fase 4" />
}
