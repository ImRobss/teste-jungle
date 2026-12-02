import { useRef, useState, type ReactNode } from 'react'

import { NETWORK_LABELS, WALLET_TYPE_LABELS, type Wallet } from '@/shared/contracts'
import type { Session } from '@/shared/session'
import { Button } from '@/shared/ui/button'

import { WalletForm } from './wallet-form'

function SectionHeader({
  id,
  title,
  description,
  children,
}: {
  id: string
  title: string
  description: string
  children?: ReactNode
}) {
  return (
    <div className="mb-8">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h2 id={id} className="text-base leading-6 font-bold">
          {title}
        </h2>
        <div className="flex flex-wrap items-center gap-x-3">{children}</div>
      </div>
      <p className="mt-1 text-sm break-words text-text-secondary">{description}</p>
    </div>
  )
}

/** Figma keeps the primary form open; "Adicionar" leads to it while there is no wallet. */
export function PrimaryWallet({
  session,
  wallet,
  updating,
}: {
  session: Session
  wallet: Wallet | undefined
  updating: boolean
}) {
  const formRef = useRef<HTMLDivElement>(null)
  return (
    <section aria-labelledby="carteira-principal">
      <SectionHeader
        id="carteira-principal"
        title="Carteira principal"
        description="Estas carteiras ficam disponíveis no pagamento e para receber NFTs comprados."
      >
        {wallet && updating ? (
          <span className="text-xs text-text-secondary">Atualizando…</span>
        ) : null}
        {wallet ? null : (
          <Button
            variant="link"
            className="h-6 px-0 text-base"
            aria-label="Adicionar carteira principal"
            onClick={() => formRef.current?.querySelector('input')?.focus()}
          >
            Adicionar
          </Button>
        )}
      </SectionHeader>
      <div ref={formRef}>
        <WalletForm session={session} walletRole="primary" wallet={wallet} initial={wallet} />
      </div>
    </section>
  )
}

function summary(w: Wallet) {
  const address = `${w.address.slice(0, 6)}…${w.address.slice(-4)}`
  return `${w.nickname} · ${WALLET_TYPE_LABELS[w.type]} · ${NETWORK_LABELS[w.network]} · ${address}`
}

export function SecondaryWallet({
  session,
  wallet,
  primary,
}: {
  session: Session
  wallet: Wallet | undefined
  primary: Wallet | undefined
}) {
  const [open, setOpen] = useState(false)
  const [sameAsPrimary, setSameAsPrimary] = useState(false)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const action = open ? 'Cancelar' : wallet ? 'Editar' : 'Adicionar'

  const show = (next: { open: boolean; same: boolean }) => {
    setOpen(next.open)
    setSameAsPrimary(next.same)
  }

  return (
    <section aria-labelledby="carteira-secundaria">
      <SectionHeader
        id="carteira-secundaria"
        title="Carteira secundária"
        description={wallet ? summary(wallet) : 'Você ainda não adicionou uma carteira secundária.'}
      >
        {wallet ? null : (
          <label className="inline-flex min-h-6 cursor-pointer items-center gap-2 text-sm has-disabled:cursor-not-allowed has-disabled:opacity-60">
            <input
              type="checkbox"
              disabled={!primary}
              checked={sameAsPrimary}
              onChange={(e) => show({ open: e.target.checked, same: e.target.checked })}
              className="size-4 appearance-none rounded-full border-2 border-primary checked:bg-primary checked:shadow-[inset_0_0_0_2px_var(--background)]"
            />
            Igual à carteira principal
          </label>
        )}
        <Button
          ref={toggleRef}
          variant="link"
          className="h-6 px-0 text-base"
          aria-expanded={open}
          aria-label={`${action} carteira secundária`}
          onClick={() => show({ open: !open, same: false })}
        >
          {action}
        </Button>
      </SectionHeader>
      {open ? (
        <WalletForm
          // A new prefill starts a new form.
          key={sameAsPrimary ? 'copy' : 'own'}
          session={session}
          walletRole="secondary"
          wallet={wallet}
          initial={wallet ?? (sameAsPrimary ? primary : undefined)}
          onSaved={() => {
            show({ open: false, same: false })
            toggleRef.current?.focus()
          }}
        />
      ) : null}
    </section>
  )
}
