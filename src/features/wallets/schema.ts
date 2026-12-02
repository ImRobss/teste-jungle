import { z } from 'zod'

import {
  NETWORKS,
  WALLET_TYPES,
  WalletInputSchema,
  type CreateWalletRequest,
  type Wallet,
} from '@/shared/contracts'
import { ensBase, EnsBaseSchema, ensName } from '@/shared/lib/ens'

const fields = WalletInputSchema.shape

export const WalletFormSchema = z.object({
  displayName: fields.displayName,
  nickname: fields.nickname,
  network: z.string().pipe(z.enum(NETWORKS, 'Selecione uma rede')),
  profileName: fields.profileName,
  address: fields.address,
  secondaryAddress: fields.secondaryAddress.unwrap(),
  type: z.string().pipe(z.enum(WALLET_TYPES, 'Selecione uma carteira')),
  referralCode: fields.referralCode,
  email: fields.email,
  ensName: EnsBaseSchema,
})

export type WalletFormInput = z.input<typeof WalletFormSchema>
export type WalletFormValues = z.output<typeof WalletFormSchema>
export type WalletFields = Omit<CreateWalletRequest, 'role'>

export function toWalletForm(wallet: Wallet | undefined): WalletFormInput {
  return {
    displayName: wallet?.displayName ?? '',
    nickname: wallet?.nickname ?? '',
    network: wallet?.network ?? '',
    profileName: wallet?.profileName ?? '',
    address: wallet?.address ?? '',
    secondaryAddress: wallet?.secondaryAddress ?? '',
    type: wallet?.type ?? '',
    referralCode: wallet?.referralCode ?? '',
    email: wallet?.email ?? '',
    ensName: ensBase(wallet?.ensName ?? null),
  }
}

export function toWalletFields(v: WalletFormValues): WalletFields {
  return { ...v, secondaryAddress: v.secondaryAddress || null, ensName: ensName(v.ensName) }
}
