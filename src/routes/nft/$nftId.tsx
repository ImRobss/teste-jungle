import { noop } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'

import { nftQuery } from '@/features/nft/api'
import { NftDetail } from '@/features/nft/components/nft-detail'

export const Route = createFileRoute('/nft/$nftId')({
  loader: ({ context: { queryClient }, params }) => {
    queryClient.query(nftQuery(params.nftId)).catch(noop)
  },
  head: () => ({ meta: [{ title: 'Detalhes do NFT · Kurio' }] }),
  component: NftDetailPage,
})

function NftDetailPage() {
  const { nftId } = Route.useParams()
  // Keyed: quantity, edition and gallery start over for each NFT.
  return <NftDetail key={nftId} nftId={nftId} />
}
