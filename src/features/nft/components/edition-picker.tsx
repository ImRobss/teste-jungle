import { useId } from 'react'

import type { Edition } from '@/shared/contracts'
import { cn } from '@/shared/lib/utils'

/** Native radio group styled as the Figma pills. Sold-out editions cannot be chosen. */
export function EditionPicker({
  editions,
  selectedId,
  onSelect,
}: {
  editions: readonly Edition[]
  selectedId: string | null
  onSelect: (id: string) => void
}) {
  const name = useId()
  return (
    <fieldset>
      <legend className="text-sm font-bold">Edição:</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {editions.map((edition) => {
          const soldOut = edition.available === 0
          const checked = edition.id === selectedId
          return (
            <label
              key={edition.id}
              className={cn(
                'inline-flex min-h-8 cursor-pointer items-center rounded-full border border-border-soft px-3 text-sm text-text-secondary transition-colors hover:border-primary has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring',
                checked && 'border-primary font-bold text-text-accent',
                soldOut && 'cursor-not-allowed border-dashed line-through hover:border-border-soft',
              )}
            >
              <input
                type="radio"
                name={name}
                value={edition.id}
                checked={checked}
                disabled={soldOut}
                onChange={() => onSelect(edition.id)}
                className="sr-only"
              />
              {edition.label}
              {soldOut ? <span className="sr-only"> (esgotada)</span> : null}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
