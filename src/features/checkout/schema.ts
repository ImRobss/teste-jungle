import { z } from 'zod'

import {
  CollectorSchema,
  NetworkSchema,
  WalletTypeSchema,
  type CreateOrderRequest,
  type User,
  type Wallet,
} from '@/shared/contracts'
import { ensBase, EnsBaseSchema, ensName } from '@/shared/lib/ens'
import { parseJson } from '@/shared/lib/stored-value'
import { storageKeys } from '@/shared/query/keys'

const collector = CollectorSchema.shape

export const CheckoutSchema = z.object({
  displayName: collector.displayName,
  username: collector.username,
  network: NetworkSchema,
  profileName: collector.profileName,
  referralCode: collector.referralCode,
  email: collector.email,
  ensName: EnsBaseSchema,
  note: z.string().trim().max(500),
  walletId: z.string().min(1, 'Selecione uma carteira'),
  type: WalletTypeSchema,
})
export type CheckoutInput = z.input<typeof CheckoutSchema>
export type CheckoutValues = z.output<typeof CheckoutSchema>

export function toOrderRequest(v: CheckoutValues, quoteId: string): CreateOrderRequest {
  return {
    quoteId,
    walletId: v.walletId,
    network: v.network,
    collector: {
      displayName: v.displayName,
      username: v.username,
      profileName: v.profileName,
      email: v.email,
      ensName: ensName(v.ensName),
      referralCode: v.referralCode,
      ...(v.note ? { note: v.note } : {}),
    },
  }
}

/** Starts from the user's account and wallet. */
export function initialValues(user: User, wallet: Wallet): CheckoutInput {
  return {
    displayName: wallet.displayName,
    username: user.username,
    network: wallet.network,
    profileName: wallet.profileName,
    referralCode: wallet.referralCode,
    email: wallet.email,
    ensName: ensBase(wallet.ensName),
    note: '',
    walletId: wallet.id,
    type: wallet.type,
  }
}

/**
 * What was typed survives a refresh and a login in the middle of the checkout. Session storage:
 * personal data does not outlive the tab (and logout drops it).
 */
const DraftSchema = z.object({
  displayName: z.string(),
  username: z.string(),
  network: NetworkSchema,
  profileName: z.string(),
  referralCode: z.string(),
  email: z.string(),
  ensName: z.string(),
  note: z.string(),
  walletId: z.string(),
  type: WalletTypeSchema,
})

const draftKey = (userId: string) => storageKeys.user(userId, 'checkout-draft')

export function readDraft(userId: string): CheckoutInput | null {
  try {
    return DraftSchema.safeParse(parseJson(sessionStorage.getItem(draftKey(userId)))).data ?? null
  } catch {
    return null
  }
}

export function writeDraft(userId: string, values: CheckoutInput | null) {
  try {
    if (values) sessionStorage.setItem(draftKey(userId), JSON.stringify(values))
    else sessionStorage.removeItem(draftKey(userId))
  } catch {
    // Storage blocked: the draft lasts while the page is open.
  }
}
