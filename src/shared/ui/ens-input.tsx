import type { ComponentProps } from 'react'

import { cn } from '@/shared/lib/utils'

import { fieldClass } from './field-class'
import { Input } from './input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './select'

/** Figma: domain select (`.eth` is the only ENS domain) + the name without the suffix. */
export function EnsInput(props: ComponentProps<'input'>) {
  return (
    <div className="flex gap-2.5">
      <Select value=".eth">
        <SelectTrigger aria-label="Domínio ENS" className={cn(fieldClass, 'w-20 border px-2.5')}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent align="start">
          <SelectItem value=".eth">.eth</SelectItem>
        </SelectContent>
      </Select>
      <Input {...props} maxLength={40} autoCapitalize="none" className={fieldClass} />
    </div>
  )
}
