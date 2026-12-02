import { CircleAlert } from 'lucide-react'
import { useId, type ReactNode } from 'react'

import { cn } from '@/shared/lib/utils'

export interface FieldControlProps {
  id: string
  'aria-invalid': boolean
  'aria-describedby': string | undefined
  'aria-required': boolean
}

/** Label + control + message. The error is tied to the control by `aria-describedby`. */
export function FormField({
  label,
  error,
  required = false,
  hideLabel = false,
  className,
  children,
}: {
  label: string
  error?: string | undefined
  required?: boolean
  hideLabel?: boolean
  className?: string
  children: (control: FieldControlProps) => ReactNode
}) {
  const id = useId()
  const messageId = `${id}-message`
  return (
    <div className={cn('flex min-w-0 flex-col', className)}>
      <label
        htmlFor={id}
        className={hideLabel ? 'sr-only' : 'mb-2 text-sm leading-6 text-text-primary'}
      >
        {label}
        {required && !hideLabel ? (
          <span aria-hidden="true" className="ml-1 text-text-coral">
            *
          </span>
        ) : null}
      </label>
      {children({
        id,
        'aria-invalid': error !== undefined,
        'aria-describedby': error === undefined ? undefined : messageId,
        'aria-required': required,
      })}
      {error === undefined ? null : (
        <p
          id={messageId}
          className="mt-1 flex items-start gap-1 text-xs text-destructive-foreground"
        >
          <CircleAlert className="mt-px size-3.5 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  )
}

/** Failure of the whole form (network, credentials, conflict). */
export function FormAlert({ message }: { message: string | undefined }) {
  if (!message) return null
  return (
    <p
      role="alert"
      className="flex items-start gap-2 rounded-sm border border-destructive-foreground px-3 py-2 text-xs text-text-primary"
    >
      <CircleAlert className="size-4 shrink-0 text-destructive-foreground" aria-hidden="true" />
      {message}
    </p>
  )
}
