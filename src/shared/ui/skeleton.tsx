import type * as React from 'react'

import { cn } from '@/shared/lib/utils'

type SkeletonProps = React.ComponentProps<'div'> & {
  /** Use `rounded-full` etc. via className; `shape="circle"` is a shortcut. */
  shape?: 'rect' | 'circle' | 'text'
}

/**
 * Loading placeholder with a moving shimmer gradient.
 *
 * - Give it the same box as the real content (width/height/aspect-ratio) to keep CLS ≈ 0.
 * - `prefers-reduced-motion: reduce` → the shimmer is removed and a static tint is shown
 *   (`motion-reduce:animate-none`), plus the global reduced-motion guard in index.css.
 * - Purely decorative: hidden from assistive tech. Announce loading on the container
 *   instead (`aria-busy="true"` + a visually hidden label), e.g. via <SkeletonGroup>.
 */
function Skeleton({ className, shape = 'rect', ...props }: SkeletonProps) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden="true"
      className={cn(
        'animate-shimmer bg-skeleton motion-reduce:animate-none motion-reduce:bg-none',
        'bg-(--skeleton-base) bg-size-[200%_100%] bg-no-repeat',
        shape === 'rect' && 'rounded-md',
        shape === 'circle' && 'rounded-full',
        shape === 'text' && 'h-[1em] rounded-sm',
        className,
      )}
      {...props}
    />
  )
}

type SkeletonGroupProps = React.ComponentProps<'div'> & {
  /** Screen-reader text announced while loading. */
  label?: string
}

/** Wraps a set of skeletons and exposes a single accessible "loading" state. */
function SkeletonGroup({ label = 'Carregando…', children, ...props }: SkeletonGroupProps) {
  return (
    <div role="status" aria-busy="true" aria-live="polite" {...props}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  )
}

export { Skeleton, SkeletonGroup }
