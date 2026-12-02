import { Eye, EyeOff } from 'lucide-react'
import { useState, type ComponentProps } from 'react'

import { cn } from '@/shared/lib/utils'

import { Input } from './input'

export function PasswordInput({
  className,
  fieldName,
  ...props
}: ComponentProps<'input'> & { fieldName: string }) {
  const [visible, setVisible] = useState(false)
  const Icon = visible ? Eye : EyeOff
  return (
    <div className="relative">
      <Input {...props} type={visible ? 'text' : 'password'} className={cn(className, 'pr-12')} />
      <button
        type="button"
        aria-label={`Mostrar ${fieldName}`}
        aria-pressed={visible}
        onClick={() => setVisible((v) => !v)}
        className="absolute inset-y-0 right-0 grid w-11 cursor-pointer place-items-center rounded-sm text-tan hover:text-text-primary"
      >
        <Icon className="size-5" aria-hidden="true" />
      </button>
    </div>
  )
}
