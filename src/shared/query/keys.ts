/**
 * Query key factories: the only place query keys are built.
 *
 * Public data (catalog, NFT detail) is shared by everyone. Private data always lives
 * under `['user', userId, …]`, so:
 *  - two users never share a cache entry, even if `queryClient.clear()` were skipped;
 *  - `queryClient.removeQueries({ queryKey: queryKeys.user(id).all })` drops one user's data;
 *  - socket events for a previous session can be matched and discarded by `userId`.
 *
 * Features must not write literal key arrays; use these factories.
 */

export type UserId = string

/** Catalog params mirror the validated URL search params (src/features/catalog/search.ts). */
export type CatalogParams = Readonly<
  Record<string, string | number | boolean | readonly string[] | undefined>
>

export const queryKeys = {
  /** Current session (`GET /auth/session`). Not user-scoped: it is what resolves the user. */
  session: () => ['session'] as const,

  /** Prefix of every user's private data (dropped when a session ends). */
  private: () => ['user'] as const,

  catalog: {
    all: () => ['catalog'] as const,
    list: (params: CatalogParams) => ['catalog', 'list', params] as const,
    featured: () => ['catalog', 'featured'] as const,
  },

  nft: {
    all: () => ['nft'] as const,
    detail: (nftId: string) => ['nft', nftId] as const,
  },

  /** Quotes of the guest (local) cart. Not private: the guest cart lives on this device. */
  guestQuote: {
    all: () => ['guest', 'quote'] as const,
    detail: (input: Readonly<Record<string, unknown>>) => ['guest', 'quote', input] as const,
  },

  user: (userId: UserId) => {
    const all = ['user', userId] as const
    return {
      all,
      favorites: () => [...all, 'favorites'] as const,
      cart: () => [...all, 'cart'] as const,
      /** Prefix of every quote of this user (invalidate on nft.updated). */
      quotes: () => [...all, 'quote'] as const,
      quote: (input: Readonly<Record<string, unknown>>) => [...all, 'quote', input] as const,
      orders: () => [...all, 'orders'] as const,
      order: (orderId: string) => [...all, 'orders', orderId] as const,
      profile: () => [...all, 'profile'] as const,
      wallets: () => [...all, 'wallets'] as const,
      walletConnection: () => [...all, 'wallet-connection'] as const,
    }
  },
}

/**
 * Guest cart lives in localStorage, not in the Query cache; it gets merged into the
 * server cart on login. Kept here so storage keys are scoped like query keys.
 */
export const storageKeys = {
  guestCart: 'kurio:guest:cart',
  /** Other data of this device's visitor (coupon, pending merge…). */
  guest: (name: string) => `kurio:guest:${name}`,
  /** Prefix of every user's private storage. */
  userPrefix: 'kurio:user:',
  /** Private, per-user storage (e.g. pending Idempotency-Key). Cleared on logout. */
  user: (userId: UserId, name: string) => `kurio:user:${userId}:${name}`,
} as const
