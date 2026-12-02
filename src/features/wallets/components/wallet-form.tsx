import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm, type Control } from 'react-hook-form'
import { toast } from 'sonner'

import {
  NETWORK_LABELS,
  NETWORKS,
  WALLET_TYPE_LABELS,
  WALLET_TYPES,
  type Wallet,
  type WalletRole,
} from '@/shared/contracts'
import { applyApiErrors } from '@/shared/lib/form-errors'
import { cn } from '@/shared/lib/utils'
import type { Session } from '@/shared/session'
import { Button } from '@/shared/ui/button'
import { EnsInput } from '@/shared/ui/ens-input'
import { fieldClass } from '@/shared/ui/field-class'
import { FormAlert, FormField } from '@/shared/ui/form-field'
import { Input } from '@/shared/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'

import { useSaveWallet } from '../hooks'
import {
  toWalletFields,
  toWalletForm,
  WalletFormSchema,
  type WalletFormInput,
  type WalletFormValues,
} from '../schema'

const FIELDS = WalletFormSchema.keyof().options
const ROLE_LABEL: Record<WalletRole, string> = { primary: 'principal', secondary: 'secundária' }

export function WalletForm({
  session,
  walletRole,
  wallet,
  initial,
  onSaved,
}: {
  session: Session
  walletRole: WalletRole
  /** The saved wallet of this role (update) or undefined (create). */
  wallet: Wallet | undefined
  /** Values the form starts with. */
  initial: Wallet | undefined
  onSaved?: () => void
}) {
  const form = useForm<WalletFormInput, unknown, WalletFormValues>({
    resolver: zodResolver(WalletFormSchema),
    values: toWalletForm(initial),
    resetOptions: { keepDirtyValues: true, keepErrors: true },
  })
  const { errors, dirtyFields } = form.formState
  const save = useSaveWallet(session, walletRole, wallet)
  const submit = form.handleSubmit((values) => {
    if (save.isPending) return
    if (wallet && Object.keys(dirtyFields).length === 0) {
      toast('Nenhuma alteração para salvar.')
      return
    }
    save.mutate(toWalletFields(values), {
      onSuccess: (saved) => {
        form.reset(toWalletForm(saved))
        toast.success(`Carteira ${ROLE_LABEL[walletRole]} salva.`)
        onSaved?.()
      },
      onError: (error) => applyApiErrors(error, form.setError, FIELDS),
    })
  })

  return (
    <form
      noValidate
      aria-label={`Carteira ${ROLE_LABEL[walletRole]}`}
      onSubmit={(e) => void submit(e)}
    >
      <div className="grid gap-x-7 gap-y-6 md:grid-cols-2">
        <FormField label="Nome de exibição" required error={errors.displayName?.message}>
          {(control) => (
            <Input
              {...control}
              {...form.register('displayName')}
              maxLength={40}
              className={fieldClass}
            />
          )}
        </FormField>
        <FormField label="Apelido da carteira" required error={errors.nickname?.message}>
          {(control) => (
            <Input
              {...control}
              {...form.register('nickname')}
              maxLength={40}
              className={fieldClass}
            />
          )}
        </FormField>
        <SelectField
          control={form.control}
          name="network"
          label="Rede"
          placeholder="Selecione uma rede"
          options={NETWORKS.map((value) => ({ value, label: NETWORK_LABELS[value] }))}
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
        <FormField label="Endereço da carteira" required error={errors.address?.message}>
          {(control) => (
            <Input
              {...control}
              {...form.register('address')}
              autoCapitalize="none"
              spellCheck={false}
              placeholder="Endereço 0x da carteira"
              className={fieldClass}
            />
          )}
        </FormField>
        <FormField
          label="ENS ou carteira secundária"
          hideLabel
          className="md:pt-8"
          error={errors.secondaryAddress?.message}
        >
          {(control) => (
            <Input
              {...control}
              {...form.register('secondaryAddress')}
              maxLength={80}
              autoCapitalize="none"
              spellCheck={false}
              placeholder="ENS ou carteira secundária (opcional)"
              className={fieldClass}
            />
          )}
        </FormField>
        <SelectField
          control={form.control}
          name="type"
          label="Tipo de carteira"
          placeholder="Selecione uma carteira"
          options={WALLET_TYPES.map((value) => ({ value, label: WALLET_TYPE_LABELS[value] }))}
        />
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
      <div className="mt-8 flex flex-col items-start gap-4">
        <FormAlert message={errors.root?.server?.message} />
        <Button type="submit" aria-disabled={save.isPending} className="font-bold">
          {save.isPending ? 'Salvando…' : 'Salvar carteira'}
        </Button>
      </div>
    </form>
  )
}

function SelectField({
  control,
  name,
  label,
  placeholder,
  options,
}: {
  control: Control<WalletFormInput, unknown, WalletFormValues>
  name: 'network' | 'type'
  label: string
  placeholder: string
  options: { value: string; label: string }[]
}) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <FormField label={label} required error={fieldState.error?.message}>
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
                className={cn(fieldClass, 'w-full border data-[placeholder]:text-tan')}
              >
                <SelectValue placeholder={placeholder} />
              </SelectTrigger>
              <SelectContent align="start">
                {options.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </FormField>
      )}
    />
  )
}
