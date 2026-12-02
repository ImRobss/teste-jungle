import type { LineRef, Order, Quote, Wallet, WalletConnection } from '@/shared/contracts'

import { nftFixtures, type DbNft } from '../fixtures/nfts'
import { userFixtures } from '../fixtures/users'
import { hashPassword, randomSalt } from '../lib/crypto'

export interface DbUser {
  id: string
  username: string
  displayName: string
  email: string
  passwordHash: string
  salt: string
  avatarUrl: string | null
  ensName: string | null
  walletNickname: string | null
  version: number
}

export interface DbSession {
  token: string
  userId: string
  expiresAt: number
}

export interface DbCartLine {
  id: string
  nftId: string
  editionId: string
  quantity: number
}

export interface DbQuote {
  quote: Quote
  items: LineRef[]
  couponCode: string | null
  userId: string | null
}

export interface DbOrder {
  order: Order
  userId: string
  idempotencyKey: string
  payloadHash: string
  /** Epoch ms when the simulated payment settles; null = stays pending ("hang"). */
  settleAt: number | null
  outcome: 'confirm' | 'reject' | 'hang'
}

export interface DbState {
  schema: 1
  nfts: DbNft[]
  users: DbUser[]
  sessions: DbSession[]
  favorites: Record<string, { nftIds: string[]; version: number }>
  carts: Record<string, { lines: DbCartLine[]; version: number; updatedAt: string }>
  quotes: Record<string, DbQuote>
  orders: DbOrder[]
  wallets: Record<string, Wallet[]>
  /** Idempotency keys that already simulated the "timeout after create" failure. */
  timedOutKeys: string[]
  /** Optional: absent in states persisted before the checkout existed. */
  connections?: Record<string, WalletConnection>
  /** Cart merges already applied, as `userId:Idempotency-Key`. */
  mergeKeys?: string[]
}

export const STORAGE_KEY = 'kurio:mock:db:v1'

/** Builds the known initial state. Async because passwords are hashed with WebCrypto. */
export async function createSeedState(): Promise<DbState> {
  const users = await Promise.all(
    userFixtures.map(async (u): Promise<DbUser> => {
      const salt = randomSalt()
      return {
        id: u.id,
        username: u.username,
        displayName: u.displayName,
        email: u.email,
        passwordHash: await hashPassword(u.password, salt),
        salt,
        avatarUrl: null,
        ensName: u.ensName,
        walletNickname: u.walletNickname,
        version: 1,
      }
    }),
  )
  const now = new Date().toISOString()
  return {
    schema: 1,
    nfts: nftFixtures(),
    users,
    sessions: [],
    favorites: Object.fromEntries(
      userFixtures.map((u) => [u.id, { nftIds: [...u.favorites], version: 1 }]),
    ),
    carts: Object.fromEntries(
      userFixtures.map((u) => [u.id, { lines: [], version: 1, updatedAt: now }]),
    ),
    quotes: {},
    orders: [],
    wallets: Object.fromEntries(
      userFixtures.map((u) => [u.id, u.wallets.map((w) => ({ ...w, version: 1 }))]),
    ),
    timedOutKeys: [],
  }
}
