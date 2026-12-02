import { CircleCheck, Unplug } from 'lucide-react'
import { toast } from 'sonner'

import {
  NETWORK_LABELS,
  WALLET_TYPE_LABELS,
  WALLET_TYPES,
  type Network,
  type Wallet,
  type WalletConnection,
  type WalletType,
} from '@/shared/contracts'
import { shortHash } from '@/shared/lib/short-hash'
import type { Session } from '@/shared/session'
import { Button } from '@/shared/ui/button'
import { FormAlert } from '@/shared/ui/form-field'

import { useConnection } from '../connection'
import { RadioCard } from './radio-card'

/** "Carteira e rede": provider + simulated connection of the selected wallet. */
export function WalletConnect({
  session,
  wallet,
  network,
  type,
  onType,
  connection,
  required,
}: {
  session: Session
  wallet: Wallet
  network: Network
  type: WalletType
  onType: (type: WalletType) => void
  /** Only when it is for this very wallet, provider and network. */
  connection: WalletConnection | null
  /** The user tried to go on without connecting. */
  required: boolean
}) {
  const { connect, disconnect } = useConnection(session)
  const busy = connect.isPending || disconnect.isPending
  const failure =
    connect.error?.message ??
    disconnect.error?.message ??
    (required && !connection ? 'Conecte a carteira para revisar a compra.' : undefined)

  return (
    <fieldset className="min-w-0">
      <legend className="mb-4 w-full text-base font-bold md:text-center">Carteira e rede</legend>
      <div className="flex flex-col gap-4">
        {WALLET_TYPES.map((value) => (
          <RadioCard
            key={value}
            name="provider"
            value={value}
            checked={type === value}
            onChange={() => {
              connect.reset()
              onType(value)
            }}
            radioLast
          >
            <span
              aria-hidden="true"
              className="grid size-10 place-items-center rounded-full border border-border bg-surface-raised text-sm font-bold text-text-accent md:hidden"
            >
              {WALLET_TYPE_LABELS[value].charAt(0)}
            </span>
            <span>{WALLET_TYPE_LABELS[value]}</span>
          </RadioCard>
        ))}

        <div role="status" className="flex min-h-10 items-center gap-2 text-sm">
          {connection ? (
            <>
              <CircleCheck className="size-5 shrink-0 text-text-accent" aria-hidden="true" />
              <span className="min-w-0">
                Conectada: {shortHash(wallet.address)} na {NETWORK_LABELS[network]}
              </span>
            </>
          ) : (
            <>
              <Unplug className="size-5 shrink-0 text-tan" aria-hidden="true" />
              Nenhuma carteira conectada
            </>
          )}
        </div>
        <FormAlert message={failure} />
        <Button
          type="button"
          variant="outline"
          aria-disabled={busy}
          onClick={() => {
            if (busy) return
            connect.reset()
            disconnect.reset()
            if (connection) {
              disconnect.mutate(undefined, {
                onSuccess: () => toast('Carteira desconectada.'),
              })
            } else {
              connect.mutate(
                { walletId: wallet.id, type, network },
                { onSuccess: () => toast.success('Carteira conectada.') },
              )
            }
          }}
        >
          {connect.isPending
            ? 'Conectando…'
            : disconnect.isPending
              ? 'Desconectando…'
              : connection
                ? 'Desconectar'
                : 'Conectar carteira'}
        </Button>
      </div>
    </fieldset>
  )
}
