import { Minus, Plus } from 'lucide-react'

const buttonClass =
  'grid h-10 w-7 cursor-pointer place-items-center rounded-full bg-primary text-primary-foreground transition-colors hover:bg-primary-light aria-disabled:cursor-not-allowed aria-disabled:opacity-50 md:h-12 md:w-8'

/** `aria-disabled` at the limits (instead of `disabled`) keeps the keyboard focus in place. */
export function QuantityStepper({
  value,
  max,
  onChange,
}: {
  value: number
  max: number
  onChange: (next: number) => void
}) {
  const atMin = value <= 1
  const atMax = value >= max
  return (
    <div role="group" aria-label="Quantidade" className="flex items-center gap-3">
      <button
        type="button"
        aria-label="Diminuir quantidade"
        aria-disabled={atMin}
        onClick={() => !atMin && onChange(value - 1)}
        className={buttonClass}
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
        className={buttonClass}
      >
        <Plus className="size-5" aria-hidden="true" />
      </button>
    </div>
  )
}
