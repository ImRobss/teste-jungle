import {
  COLLECTION_LABELS,
  COLLECTIONS,
  type Collection,
  type Edition,
  type Image,
  type Network,
  type Nft,
} from '@/shared/contracts'

import { createRng } from '../lib/random'

/**
 * Catalog fixtures. The Figma uses only 4 artworks, repeated under different names
 * (docs/FIGMA.md → Assets); the 48 NFTs reuse them with deterministic variation of name,
 * price, collection, network and editions (fixed seed → identical data on every reset,
 * which keeps visual regression stable).
 */

export interface DbNft extends Nft {
  /** Mock-only flags behind the "Novos lançamentos" / "Em alta" tabs and the hero. */
  featured: boolean
  isNew: boolean
  trendingScore: number
}

const ARTS = {
  varsity: { file: 'ape-varsity', desc: 'macaco marrom de óculos redondos e jaqueta verde' },
  bucket: { file: 'ape-bucket-hat', desc: 'gorila cinza de chapéu e moletom roxo' },
  turtleneck: { file: 'ape-turtleneck', desc: 'macaco preto de gola alta e blazer claro' },
  headphones: { file: 'ape-headphones', desc: 'macaco laranja com fones de ouvido verdes' },
} as const
type Art = keyof typeof ARTS

function image(art: Art, name: string): Image {
  const { file, desc } = ARTS[art]
  return {
    src: `/assets/nfts/${file}-500.webp`,
    srcSet: `/assets/nfts/${file}-250.webp 250w, /assets/nfts/${file}-500.webp 500w`,
    width: 500,
    height: 500,
    alt: `${name}: arte do NFT, ${desc}`,
  }
}

interface Seed {
  name: string
  art: Art
  price?: string
  compareAtPrice?: string
}

// First 9 come straight from the Figma frames (names, art and prices).
const SEEDS: Seed[] = [
  { name: 'Emerald Ape #042', art: 'varsity', price: '1.19' },
  { name: 'Sage Nomad #009', art: 'bucket', price: '1.69' },
  { name: 'Neon Vessel #552', art: 'turtleneck', price: '1.99', compareAtPrice: '2.29' },
  { name: 'Cosmic Bloom #118', art: 'bucket', price: '1.29' },
  { name: 'Violet Nomad #314', art: 'bucket', price: '1.39' },
  { name: 'Ivory Baron #088', art: 'turtleneck', price: '1.79' },
  { name: 'Golden Beat #207', art: 'headphones', price: '0.99' },
  { name: 'Golden Frequency #071', art: 'headphones', price: '2.49' },
  { name: 'Golden Signal #160', art: 'headphones', price: '0.39' },
  { name: 'Amber Drift #301', art: 'varsity', price: '0.02' },
  { name: 'Velvet Monarch #512', art: 'turtleneck', price: '12.30' },
  { name: 'Jade Wanderer #233', art: 'bucket' },
  { name: 'Copper Pulse #145', art: 'headphones' },
  { name: 'Onyx Regent #077', art: 'turtleneck' },
  { name: 'Moss Voyager #406', art: 'bucket' },
  { name: 'Saffron Echo #019', art: 'headphones' },
  { name: 'Forest Scholar #264', art: 'varsity' },
  { name: 'Lilac Hermit #388', art: 'bucket' },
  { name: 'Obsidian Duke #031', art: 'turtleneck' },
  { name: 'Citrus Rhythm #452', art: 'headphones' },
  { name: 'Mint Captain #127', art: 'varsity' },
  { name: 'Plum Drifter #219', art: 'bucket' },
  { name: 'Graphite Count #605', art: 'turtleneck' },
  { name: 'Honey Tempo #342', art: 'headphones' },
  { name: 'Pine Rookie #058', art: 'varsity' },
  { name: 'Orchid Pilgrim #471', art: 'bucket' },
  { name: 'Slate Baron #190', art: 'turtleneck' },
  { name: 'Marigold Wave #283', art: 'headphones' },
  { name: 'Clover Ace #366', art: 'varsity' },
  { name: 'Iris Rambler #097', art: 'bucket' },
  { name: 'Charcoal Envoy #520', art: 'turtleneck' },
  { name: 'Tangerine Loop #014', art: 'headphones' },
  { name: 'Fern Varsity #239', art: 'varsity' },
  { name: 'Mauve Nomad #411', art: 'bucket' },
  { name: 'Ebony Consul #172', art: 'turtleneck' },
  { name: 'Apricot Bass #305', art: 'headphones' },
  { name: 'Basil Champion #046', art: 'varsity' },
  { name: 'Amethyst Rover #158', art: 'bucket' },
  { name: 'Ink Chancellor #427', art: 'turtleneck' },
  { name: 'Sunset Melody #261', art: 'headphones' },
  { name: 'Olive Striker #333', art: 'varsity' },
  { name: 'Heather Seeker #084', art: 'bucket' },
  { name: 'Shadow Marquis #199', art: 'turtleneck' },
  { name: 'Amber Chorus #376', art: 'headphones' },
  { name: 'Ivy Laureate #021', art: 'varsity' },
  { name: 'Lavender Scout #448', art: 'bucket' },
  { name: 'Midnight Earl #112', art: 'turtleneck' },
  { name: 'Golden Cadence #290', art: 'headphones' },
]

const NETWORK_CYCLE: Network[] = [
  'ethereum',
  'ethereum',
  'polygon',
  'solana',
  'polygon',
  'ethereum',
  'solana',
]
const ATTRIBUTES: Record<Art, string[]> = {
  varsity: ['Óculos', 'Esmeralda', 'Jaqueta'],
  bucket: ['Chapéu', 'Moletom', 'Lavanda'],
  turtleneck: ['Gola alta', 'Blazer', 'Brinco'],
  headphones: ['Fones', 'Ritmo', 'Âmbar'],
}

/** Newest listing; others go back one day each. Fixed so "recent" sort is stable. */
const NEWEST = Date.UTC(2026, 10, 28, 15, 0, 0)
const DAY = 86_400_000

function cents(value: number): string {
  return `${Math.floor(value / 100)}.${String(value % 100).padStart(2, '0')}`
}

function editionsFor(index: number, id: string, rng: ReturnType<typeof createRng>): Edition[] {
  // Fully sold-out NFTs (every edition at 0) exercise the "esgotado" states.
  const soldOut = index === 13 || index === 29
  const editions: Edition[] = [
    { id: `${id}-1-1`, label: '1/1', supply: 1, available: soldOut || index % 3 === 0 ? 0 : 1 },
    { id: `${id}-1-10`, label: '1/10', supply: 10, available: soldOut ? 0 : rng.int(0, 10) },
    { id: `${id}-1-50`, label: '1/50', supply: 50, available: soldOut ? 0 : rng.int(5, 50) },
  ]
  if (!soldOut && index % 2 === 0) {
    editions.push({ id: `${id}-open`, label: 'ABERTA', supply: null, available: 999 })
  }
  return editions
}

function buildNfts(): DbNft[] {
  const rng = createRng(20261201)
  return SEEDS.map((seed, index): DbNft => {
    const number = /#(\d+)/.exec(seed.name)?.[1] ?? String(index)
    const id = `kurio-${number}`
    const tokenId = `#${number.padStart(4, '0')}`
    const collection: Collection = COLLECTIONS[index % COLLECTIONS.length] ?? 'arte-digital'
    const network: Network = NETWORK_CYCLE[index % NETWORK_CYCLE.length] ?? 'ethereum'
    const price = seed.price ?? cents(rng.int(5, 1180))
    const onSale = seed.compareAtPrice ?? (index % 7 === 4 ? cents(rng.int(1200, 1229)) : null)
    const editions = editionsFor(index, id, rng)
    const img = image(seed.art, seed.name)
    const shortName = seed.name.replace(/ #\d+$/, '')
    const editionWord = editions.find((e) => e.label === '1/50') ? '1/50' : '1/10'
    return {
      id,
      name: seed.name,
      tokenId,
      collection,
      collectionName: 'Kurio Apes',
      network,
      image: img,
      gallery: [img, { ...img, alt: `${seed.name}: detalhe da arte` }],
      price,
      compareAtPrice: onSale,
      rare: index % 5 === 2,
      available: editions.reduce((sum, e) => sum + e.available, 0),
      listedAt: new Date(NEWEST - index * DAY).toISOString(),
      description: `Um colecionável digital ${editionWord} finalizado à mão da coleção Kurio Editions, verificado na ${network === 'ethereum' ? 'Ethereum' : network === 'polygon' ? 'Polygon' : 'Solana'}, com arte desbloqueável e acesso para colecionadores.`,
      details: [
        `${shortName} é uma obra digital da coleção Kurio Editions, na categoria ${COLLECTION_LABELS[collection]}. Cada atributo fica armazenado nos metadados do token.`,
        'A propriedade inclui a arte em alta resolução, lançamentos exclusivos para colecionadores e um registro permanente de procedência registrada na rede.',
      ],
      attributes: [...ATTRIBUTES[seed.art], ...(index % 5 === 2 ? ['Raro'] : [])],
      rating: { average: Math.round((3.8 + rng.next() * 1.2) * 10) / 10, count: rng.int(3, 60) },
      contractAddress: `0x${rng.hex(40)}`,
      royaltyPercent: 5,
      editions,
      maxPerOrder: 10,
      version: 1,
      featured: index < 3,
      isNew: index < 12,
      trendingScore: rng.int(1, 100),
    }
  })
}

export function nftFixtures(): DbNft[] {
  return buildNfts()
}
