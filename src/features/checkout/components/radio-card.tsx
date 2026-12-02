import type { ComponentProps, ReactNode } from 'react'

import { cn } from '@/shared/lib/utils'

/** Figma: bordered row with an orange radio (card with the radio at the end on phones). */
export function RadioCard({
  children,
  className,
  radioLast = false,
  ...input
}: Omit<ComponentProps<'input'>, 'type'> & { children: ReactNode; radioLast?: boolean }) {
  return (
    <label
      className={cn(
        'flex min-h-11 cursor-pointer items-center gap-3 rounded-sm border border-border px-3 py-2 text-sm transition-colors hover:border-primary has-checked:border-text-primary has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring max-md:rounded-2xl max-md:bg-surface-card max-md:px-4 max-md:py-3',
        className,
      )}
    >
      <input type="radio" {...input} className="peer sr-only" />
      <span
        aria-hidden="true"
        className={cn(
          'grid size-4 shrink-0 place-items-center rounded-full border border-primary after:size-2 after:scale-0 after:rounded-full after:bg-primary peer-checked:after:scale-100',
          radioLast && 'max-md:order-last max-md:ml-auto',
        )}
      />
      {children}
    </label>
  )
}
