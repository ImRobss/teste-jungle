import { Tag, X } from 'lucide-react'
import { useState, type SyntheticEvent } from 'react'
import { toast } from 'sonner'

import { ApiRequestError } from '@/shared/api'
import type { LineRef, Network } from '@/shared/contracts'
import { FormField } from '@/shared/ui/form-field'

import { writeCoupon } from '../coupon'
import { useApplyCoupon } from '../hooks'

/** Figma: field + "Aplicar" glued together (pill on phones). */
export function CouponForm({
  userId,
  items,
  network,
  applied,
}: {
  userId: string | null
  items: LineRef[]
  network: Network
  applied: string | null
}) {
  const [code, setCode] = useState('')
  const [error, setError] = useState<string>()
  const apply = useApplyCoupon(userId, items, network)

  const submit = (e: SyntheticEvent) => {
    e.preventDefault()
    if (apply.isPending) return
    const candidate = code.trim().toUpperCase()
    if (!candidate) {
      setError('Digite um código promocional')
      return
    }
    setError(undefined)
    apply.mutate(candidate, {
      onSuccess: () => {
        setCode('')
        toast.success(`Cupom ${candidate} aplicado.`)
      },
      onError: (cause) => {
        const field = cause instanceof ApiRequestError ? cause.fieldErrors?.couponCode : undefined
        setError(field ?? cause.message)
      },
    })
  }

  if (applied) {
    return (
      <p className="flex min-h-10 items-center gap-2 rounded-sm border border-primary pl-3 text-sm">
        <Tag className="size-4 text-text-accent" aria-hidden="true" />
        <span>
          Cupom <strong>{applied}</strong> aplicado
        </span>
        <button
          type="button"
          aria-label={`Remover cupom ${applied}`}
          onClick={() => {
            writeCoupon(userId, null)
            toast(`Cupom ${applied} removido.`)
          }}
          className="ml-auto grid size-10 cursor-pointer place-items-center text-text-accent hover:text-text-primary"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </p>
    )
  }

  return (
    <form noValidate onSubmit={submit}>
      <FormField label="Código promocional" error={error} className="[&>label]:font-bold">
        {(control) => (
          <div className="flex h-10 rounded-sm border border-primary focus-within:ring-1 focus-within:ring-primary max-md:h-12 max-md:rounded-full max-md:border-border-soft">
            <input
              {...control}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              maxLength={32}
              autoComplete="off"
              autoCapitalize="characters"
              placeholder="Digite o código promocional..."
              className="min-w-0 flex-1 bg-transparent px-2 text-xs outline-none placeholder:text-tan max-md:px-4"
            />
            <button
              type="submit"
              aria-disabled={apply.isPending}
              className="cursor-pointer bg-primary px-4 text-sm font-bold text-primary-foreground hover:bg-primary-light max-md:rounded-full md:px-[18px]"
            >
              {apply.isPending ? 'Aplicando…' : 'Aplicar'}
            </button>
          </div>
        )}
      </FormField>
    </form>
  )
}
