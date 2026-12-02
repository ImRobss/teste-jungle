import type * as React from 'react'
import { Slider as SliderPrimitive } from 'radix-ui'

import { cn } from '@/shared/lib/utils'

type SliderProps = Omit<React.ComponentProps<typeof SliderPrimitive.Root>, 'value'> & {
  value: number[]
  /** One accessible name per thumb. */
  thumbLabels: readonly string[]
  /** Screen-reader text of a position (e.g. "1.20 ETH"). */
  valueText: (value: number) => string
}

function Slider({ className, value, thumbLabels, valueText, ...props }: SliderProps) {
  return (
    <SliderPrimitive.Root
      data-slot="slider"
      value={value}
      className={cn('relative flex h-6 w-full touch-none items-center select-none', className)}
      {...props}
    >
      <SliderPrimitive.Track className="relative h-1 w-full grow rounded-full bg-border-soft">
        <SliderPrimitive.Range className="absolute h-full rounded-full bg-primary" />
      </SliderPrimitive.Track>
      {value.map((v, i) => (
        <SliderPrimitive.Thumb
          key={i}
          aria-label={thumbLabels[i]}
          aria-valuetext={valueText(v)}
          className="relative block size-5 cursor-grab rounded-full border-[3px] border-surface-card bg-primary outline-none after:absolute after:-inset-2 focus-visible:outline-2 focus-visible:outline-ring"
        />
      ))}
    </SliderPrimitive.Root>
  )
}

export { Slider }
