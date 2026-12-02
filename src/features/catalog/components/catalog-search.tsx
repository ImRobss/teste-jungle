import { useLocation } from '@tanstack/react-router'
import { Search, X } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'

import { cn } from '@/shared/lib/utils'

import { useCatalogSearch } from '../hooks'

const DEBOUNCE_MS = 300

/**
 * Debounced search box synced with `?q=`. `draft` is what is being typed; it only follows the URL
 * when the URL changed for another reason (back/forward, "Limpar filtros"), so a navigation of
 * our own never overwrites characters typed meanwhile.
 */
export function CatalogSearchBox({ className }: { className?: string }) {
  const { search, setFilter } = useCatalogSearch()
  const q = search.q ?? ''
  const id = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [draft, setDraft] = useState(q)
  const [committed, setCommitted] = useState(q)
  const [seenQ, setSeenQ] = useState(q)

  if (q !== seenQ) {
    setSeenQ(q)
    if (q !== committed) {
      setCommitted(q)
      setDraft(q)
    }
  }

  const commit = (value: string) => {
    setCommitted(value)
    setFilter({ q: value || undefined })
  }

  useEffect(() => {
    const value = draft.trim()
    if (value === q) return
    const timer = setTimeout(() => {
      setCommitted(value)
      setFilter({ q: value || undefined })
    }, DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [draft, q, setFilter])

  // The header search icon navigates to #busca. The key changes on every click.
  const focusKey = useLocation({
    select: (l) => (l.hash === 'busca' ? (l.state.__TSR_key ?? 'initial') : null),
  })
  useEffect(() => {
    // Only the instance visible at this width takes the focus.
    if (focusKey !== null && inputRef.current?.offsetParent) inputRef.current.focus()
  }, [focusKey])

  return (
    <form
      role="search"
      className={cn('relative', className)}
      onSubmit={(event) => {
        event.preventDefault()
        commit(draft.trim())
      }}
    >
      <label htmlFor={id} className="sr-only">
        Buscar NFTs
      </label>
      <Search
        className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-text-secondary"
        aria-hidden="true"
      />
      <input
        ref={inputRef}
        id={id}
        type="text"
        inputMode="search"
        enterKeyHint="search"
        autoComplete="off"
        maxLength={80}
        placeholder="Explorar coleções"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        className="h-11 w-full scroll-mt-24 rounded-lg bg-surface-card pr-11 pl-11 text-sm text-text-primary placeholder:text-text-secondary"
      />
      {draft ? (
        <button
          type="button"
          aria-label="Limpar busca"
          onClick={() => {
            setDraft('')
            commit('')
            inputRef.current?.focus()
          }}
          className="absolute top-1/2 right-1 grid size-9 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-text-secondary hover:text-text-primary"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      ) : null}
    </form>
  )
}
