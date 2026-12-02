import { NftShelf } from '@/features/catalog/components/nft-shelf'
import type { Nft } from '@/shared/contracts'

/** "Mais desta coleção": up to 5 other NFTs of the same collection. */
export function RelatedNfts({ nft }: { nft: Nft }) {
  return (
    <NftShelf
      title="Mais desta coleção"
      search={{ collections: [nft.collection] }}
      excludeIds={[nft.id]}
      errorTitle="Não foi possível carregar a coleção"
    />
  )
}
