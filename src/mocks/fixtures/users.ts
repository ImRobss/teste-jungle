import type { Wallet } from '@/shared/contracts'

/**
 * Fictitious accounts (also documented in the README). Passwords are hashed with a random
 * salt on every reset (src/mocks/db), never stored in clear text.
 */
export const FIXTURE_PASSWORD = 'Kurio2026!'

export interface UserFixture {
  id: string
  username: string
  displayName: string
  email: string
  password: string
  ensName: string | null
  walletNickname: string | null
  favorites: string[]
  wallets: Omit<Wallet, 'version'>[]
}

export const userFixtures: UserFixture[] = [
  {
    id: 'u_ana',
    username: 'ana.kurio',
    displayName: 'Ana Colecionadora',
    email: 'ana@kurio.dev',
    password: FIXTURE_PASSWORD,
    ensName: 'ana-kurio.eth',
    walletNickname: 'Cofre da Ana',
    favorites: ['kurio-042', 'kurio-314'],
    wallets: [
      {
        id: 'w_ana_primary',
        role: 'primary',
        displayName: 'Ana Colecionadora',
        nickname: 'Cofre da Ana',
        network: 'ethereum',
        profileName: 'ana.kurio',
        address: '0x7A42b1c9E5d0F3a8B6c2D4e9f1A3b5C7d9E019E8',
        secondaryAddress: null,
        type: 'metamask',
        referralCode: 'KURIO-ANA',
        email: 'ana@kurio.dev',
        ensName: 'ana-kurio.eth',
      },
    ],
  },
  {
    id: 'u_bruno',
    username: 'bruno.nft',
    displayName: 'Bruno Lima',
    email: 'bruno@kurio.dev',
    password: FIXTURE_PASSWORD,
    ensName: null,
    walletNickname: null,
    favorites: [],
    wallets: [],
  },
]

/** Coupons: KURIO10 valid, LANCAMENTO5 expired, anything else is invalid. */
export const couponFixtures = [
  { code: 'KURIO10', percentOff: 10, expiresAt: '2099-12-31T23:59:59.000Z' },
  { code: 'LANCAMENTO5', percentOff: 5, expiresAt: '2025-01-01T00:00:00.000Z' },
] as const

/** Network fee per order, in ETH (Figma "Taxa estimada": 0.016 on Ethereum). */
export const networkFees = {
  ethereum: '0.016',
  polygon: '0.002',
  solana: '0.0005',
} as const
