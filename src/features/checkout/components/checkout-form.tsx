import { zodResolver } from '@hookform/resolvers/zod'
import { Link } from '@tanstack/react-router'
import { useEffect, useId, useRef, useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'

import { useCartQuote, type CartLine } from '@/features/cart/hooks'
import { diffQuotes } from '@/features/cart/quote-diff'
import { ApiRequestError } from '@/shared/api'
import {
  NETWORK_LABELS,
  NETWORKS,
  WALLET_TYPE_LABELS,
  type Quote,
  type Wallet,
  type WalletConnection,
} from '@/shared/contracts'
import { shortHash } from '@/shared/lib/short-hash'
import { cn } from '@/shared/lib/utils'
import { formatEth } from '@/shared/money'
import type { Session } from '@/shared/session'
import { Button } from '@/shared/ui/button'
import { EnsInput } from '@/shared/ui/ens-input'
import { fieldClass } from '@/shared/ui/field-class'
import { FormAlert, FormField } from '@/shared/ui/form-field'
import { Input } from '@/shared/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'

import {
  CheckoutSchema,
  initialValues,
  readDraft,
  toOrderRequest,
  writeDraft,
  type CheckoutInput,
  type CheckoutValues,
} from '../schema'
import type { SubmitOrder } from '../submit'
import { CheckoutSummary } from './checkout-summary'
import { RadioCard } from './radio-card'
import { ReviewDialog } from './review-dialog'
import { WalletConnect } from './wallet-connect'

const COLLECTOR_FIELDS = [
  'displayName',
  'username',
  'profileName',
  'referralCode',
  'email',
  'ensName',
  'note',
] as const

const ROLE_LABELS = { primary: 'Principal', secondary: 'Reserva' }

export function CheckoutForm({
  session,
  lines,
  wallets,
  connection,
  order,
}: {
  session: Session
  lines: CartLine[]
  wallets: [Wallet, ...Wallet[]]
  connection: WalletConnection | null
  order: SubmitOrder
}) {
  const userId = session.user.id
  const formId = useId()
  const submitButton = useRef<HTMLButtonElement>(null)
  const form = useForm<CheckoutInput, unknown, CheckoutValues>({
    resolver: zodResolver(CheckoutSchema),
    defaultValues: startingValues(session, wallets),
  })
  const { errors } = form.formState
  const typed = useWatch({ control: form.control, compute: (values: CheckoutInput) => values })
  const { network, type, walletId } = typed
  useEffect(() => writeDraft(userId, typed), [userId, typed])

  const wallet = wallets.find((w) => w.id === walletId) ?? wallets[0]
  const connected =
    connection?.walletId === wallet.id && connection.type === type && connection.network === network
      ? connection
      : null

  const cartQuote = useCartQuote(userId, lines, network)
  const { quote, updating, refetch } = cartQuote
  /** The quote the user looked at in the review; `null` = not reviewing. */
  const [review, setReview] = useState<{ values: CheckoutValues; accepted: Quote } | null>(null)
  const [askedToConnect, setAskedToConnect] = useState(false)
  const changes = review && quote ? diffQuotes(review.accepted, quote) : []
  const blocked = !quote || updating || quote.issues.length > 0 || cartQuote.error !== null

  const startReview = form.handleSubmit((values) => {
    if (!connected) {
      setAskedToConnect(true)
      return
    }
    if (!blocked) setReview({ values, accepted: quote })
  })

  const confirm = async () => {
    if (!review) return
    await order.submit(async () => {
      // Price, stock, coupon and fee are checked again right before buying.
      const fresh = await refetch({ throwOnError: true })
      const next = fresh.data
      if (!next || next.issues.length > 0 || diffQuotes(review.accepted, next).length > 0) {
        return null
      }
      return toOrderRequest(review.values, next.quoteId)
    })
  }

  // Field errors of the order go back to the form.
  const fieldErrors = order.error instanceof ApiRequestError ? order.error.fieldErrors : undefined
  const [handled, setHandled] = useState<Error | null>(null)
  if (order.error !== handled) {
    setHandled(order.error)
    if (fieldErrors) setReview(null)
  }
  const { setError } = form
  useEffect(() => {
    if (!fieldErrors) return
    for (const field of COLLECTOR_FIELDS) {
      const message = fieldErrors[`collector.${field}`]
      if (message) setError(field, { type: 'server', message }, { shouldFocus: true })
    }
  }, [fieldErrors, setError])

  return (
    <>
      <div className="grid items-start gap-8 pt-2 lg:grid-cols-[minmax(0,1fr)_405px]">
        <form
          id={formId}
          noValidate
          aria-label="Dados do pagamento"
          onSubmit={(e) => void startReview(e)}
          className="flex min-w-0 flex-col gap-8"
        >
          <div>
            <h2 className="mb-4 text-base font-bold">Perfil do colecionador</h2>
            <div className="grid gap-x-6 gap-y-[17px] md:grid-cols-2">
              <FormField label="Nome de exibição" required error={errors.displayName?.message}>
                {(control) => (
                  <Input
                    {...control}
                    {...form.register('displayName')}
                    maxLength={40}
                    autoComplete="name"
                    className={fieldClass}
                  />
                )}
              </FormField>
              <FormField label="Nome de usuário" required error={errors.username?.message}>
                {(control) => (
                  <Input
                    {...control}
                    {...form.register('username')}
                    maxLength={24}
                    autoCapitalize="none"
                    autoComplete="username"
                    className={fieldClass}
                  />
                )}
              </FormField>
              <Controller
                control={form.control}
                name="network"
                render={({ field, fieldState }) => (
                  <FormField label="Rede" required error={fieldState.error?.message}>
                    {(aria) => (
                      <Select
                        value={field.value}
                        // Radix reports '' when the form resets its hidden native select.
                        onValueChange={(value) => value && field.onChange(value)}
                      >
                        <SelectTrigger
                          {...aria}
                          ref={field.ref}
                          onBlur={field.onBlur}
                          className={cn(fieldClass, 'w-full border')}
                        >
                          <SelectValue placeholder="Selecione uma rede" />
                        </SelectTrigger>
                        <SelectContent align="start">
                          {NETWORKS.map((n) => (
                            <SelectItem key={n} value={n}>
                              {NETWORK_LABELS[n]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  </FormField>
                )}
              />
              <FormField label="Nome do perfil" required error={errors.profileName?.message}>
                {(control) => (
                  <Input
                    {...control}
                    {...form.register('profileName')}
                    maxLength={40}
                    className={fieldClass}
                  />
                )}
              </FormField>
              <FormField label="Endereço da carteira">
                {(control) => (
                  <Input
                    {...control}
                    readOnly
                    value={wallet.address}
                    className={cn(fieldClass, 'text-ellipsis text-text-secondary')}
                  />
                )}
              </FormField>
              <FormField label="ENS ou carteira secundária" hideLabel className="md:pt-8">
                {(control) => (
                  <Input
                    {...control}
                    readOnly
                    value={wallet.secondaryAddress ?? ''}
                    placeholder="Sem carteira secundária"
                    className={cn(fieldClass, 'text-ellipsis text-text-secondary')}
                  />
                )}
              </FormField>
              <FormField label="Tipo de carteira">
                {(control) => (
                  <Input
                    {...control}
                    readOnly
                    value={WALLET_TYPE_LABELS[wallet.type]}
                    className={cn(fieldClass, 'text-text-secondary')}
                  />
                )}
              </FormField>
              <FormField label="Código de indicação" required error={errors.referralCode?.message}>
                {(control) => (
                  <Input
                    {...control}
                    {...form.register('referralCode')}
                    maxLength={24}
                    className={fieldClass}
                  />
                )}
              </FormField>
              <FormField label="E-mail" required error={errors.email?.message}>
                {(control) => (
                  <Input
                    {...control}
                    {...form.register('email')}
                    type="email"
                    autoComplete="email"
                    className={fieldClass}
                  />
                )}
              </FormField>
              <FormField label="Nome ENS" required error={errors.ensName?.message}>
                {(control) => <EnsInput {...control} {...form.register('ensName')} />}
              </FormField>
            </div>
          </div>

          <fieldset className="min-w-0 max-md:order-first">
            <legend className="float-left text-sm max-md:text-base max-md:font-bold">
              <span className="max-md:hidden">Usar outra carteira?</span>
              <span className="md:hidden">Carteira conectada</span>
            </legend>
            <Link
              to="/carteiras"
              className="float-right text-sm font-bold text-text-accent hover:underline"
            >
              Trocar carteira
            </Link>
            <div className="clear-both grid gap-4 pt-4 md:grid-cols-2">
              {wallets.map((w) => (
                <RadioCard
                  key={w.id}
                  name="walletId"
                  value={w.id}
                  checked={w.id === wallet.id}
                  onChange={() => {
                    form.setValue('walletId', w.id)
                    form.setValue('type', w.type)
                    form.setValue('network', w.network)
                  }}
                >
                  <span className="flex min-w-0 flex-col leading-[22px]">
                    <span className="text-base font-bold">{ROLE_LABELS[w.role]}</span>
                    <span className="truncate text-text-secondary">
                      {w.nickname} · {shortHash(w.address)}
                    </span>
                    <span className="text-text-secondary">Rede {NETWORK_LABELS[w.network]}</span>
                  </span>
                </RadioCard>
              ))}
            </div>
          </fieldset>

          <FormField
            label="Observação do colecionador (opcional)"
            error={errors.note?.message}
            className="max-w-full md:w-[350px]"
          >
            {(control) => (
              <textarea
                {...control}
                {...form.register('note')}
                maxLength={500}
                className="h-[152px] w-full resize-y rounded-sm border border-border bg-transparent px-4 py-2 text-sm outline-none focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary aria-invalid:border-destructive-foreground"
              />
            )}
          </FormField>
        </form>

        <div className="flex min-w-0 flex-col gap-5">
          <CheckoutSummary userId={userId} lines={lines} network={network} cartQuote={cartQuote} />
          <WalletConnect
            session={session}
            wallet={wallet}
            network={network}
            type={type}
            onType={(next) => form.setValue('type', next)}
            connection={connected}
            required={askedToConnect}
          />
          <div className="flex justify-end gap-7 text-base font-bold md:hidden">
            <span>Total:</span>
            <span className="text-lg text-text-accent">{quote ? formatEth(quote.total) : '…'}</span>
          </div>
          {review ? null : <FormAlert message={order.error?.message} />}
          <Button
            ref={submitButton}
            type="submit"
            form={formId}
            disabled={blocked}
            className="h-14 rounded-full text-base font-bold md:h-11 md:rounded-md md:text-sm"
          >
            Revisar compra
          </Button>
        </div>
      </div>

      {review ? (
        <ReviewDialog
          values={review.values}
          wallet={wallet}
          cartQuote={cartQuote}
          changes={changes}
          connected={connected !== null}
          sending={order.sending}
          error={order.error?.message}
          onAccept={() => {
            order.clearError()
            if (quote) setReview({ ...review, accepted: quote })
          }}
          onConfirm={() => void confirm()}
          returnFocus={() => submitButton.current?.focus()}
          onClose={() => {
            order.clearError()
            setReview(null)
          }}
        />
      ) : null}
    </>
  )
}

function startingValues(session: Session, wallets: [Wallet, ...Wallet[]]): CheckoutInput {
  const draft = readDraft(session.user.id)
  if (draft && wallets.some((w) => w.id === draft.walletId)) return draft
  const primary = wallets.find((w) => w.role === 'primary') ?? wallets[0]
  return initialValues(session.user, primary)
}
