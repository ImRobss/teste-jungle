import { Minus, Plus } from 'lucide-react'

import { cn } from '@/shared/lib/utils'

const buttonClass =
  'grid h-10 w-7 cursor-pointer place-items-center rounded-full bg-primary text-primary-foreground transition-colors hover:bg-primary-light aria-disabled:cursor-not-allowed aria-disabled:opacity-50'
const sizeClass = {
  default: 'md:h-12 md:w-8',
  sm: 'max-md:size-7 max-md:border max-md:border-border-soft max-md:bg-surface-raised max-md:text-text-primary max-md:hover:bg-surface-dark max-md:[&_svg]:size-4 md:h-7 md:w-6 md:[&_svg]:size-3.5',
}

/** `aria-disabled` at the limits (instead of `disabled`) keeps the keyboard focus in place. */
export function QuantityStepper({
  value,
  max,
  onChange,
  label = 'Quantidade',
  size = 'default',
}: {
  value: number
  max: number
  onChange: (next: number) => void
  /** Group name; tells apart the steppers of a list. */
  label?: string
  size?: 'default' | 'sm'
}) {
  const atMin = value <= 1
  const atMax = value >= max
  return (
    <div role="group" aria-label={label} className="flex items-center gap-3">
      <button
        type="button"
        aria-label="Diminuir quantidade"
        aria-disabled={atMin}
        onClick={() => !atMin && onChange(value - 1)}
        className={cn(buttonClass, sizeClass[size])}
      >
        <Minus className="size-5" aria-hidden="true" />
      </button>
      <output aria-live="polite" className="min-w-6 text-center text-lg" data-testid="quantity">
        {value}
      </output>
      <button
        type="button"
        aria-label="Aumentar quantidade"
        aria-disabled={atMax}
        onClick={() => !atMax && onChange(value + 1)}
        className={cn(buttonClass, sizeClass[size])}
      >
        <Plus className="size-5" aria-hidden="true" />
      </button>
    </div>
  )
}
