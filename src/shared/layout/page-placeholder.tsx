/**
 * Temporary shell for routes whose feature lands in a later phase (see docs/PLANO.md §4).
 * Exists so deep links, refresh and navigation work from day one. No fake data.
 */
export function PagePlaceholder({ title, phase }: { title: string; phase: string }) {
  return (
    <section className="container-page py-16" aria-labelledby="page-title">
      <h1 id="page-title" className="text-h1 font-bold">
        {title}
      </h1>
      <p className="mt-3 text-sm text-text-secondary">Em construção ({phase}).</p>
    </section>
  )
}
