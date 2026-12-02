import type { QuoteChange } from '../quote-diff'

/** "era X → agora Y". The change never depends on color: both values are spelled out. */
export function ChangeList({ changes }: { changes: readonly QuoteChange[] }) {
  return (
    <ul className="flex flex-col gap-1 text-sm">
      {changes.map((c) => (
        <li key={c.id}>
          {c.label}: <span className="sr-only">era </span>
          <s className="text-text-secondary">{c.from}</s>
          <span aria-hidden="true"> → </span>
          <span className="sr-only">, agora </span>
          <strong className="text-text-accent">{c.to}</strong>
        </li>
      ))}
    </ul>
  )
}
