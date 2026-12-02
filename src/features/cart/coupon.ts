import { readStored, useStored, writeStored } from '@/shared/lib/stored-value'
import { storageKeys } from '@/shared/query/keys'

/** The applied code survives a refresh; whether it is worth anything is up to each quote. */
const keyOf = (userId: string | null) =>
  userId === null ? storageKeys.guest('coupon') : storageKeys.user(userId, 'coupon')

export const useCoupon = (userId: string | null) => useStored(keyOf(userId))
export const readCoupon = (userId: string | null) => readStored(keyOf(userId))
export const writeCoupon = (userId: string | null, code: string | null) =>
  writeStored(keyOf(userId), code)
