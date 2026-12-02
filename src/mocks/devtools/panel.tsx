import { FlaskConical, X } from 'lucide-react'
import { useEffect, useId, useState, type ReactNode } from 'react'

import { add, percentOf } from '@/shared/money'

import type { MockControl } from '../control'

function control(): MockControl {
  const c = window.__mock
  if (!c) throw new Error('window.__mock not installed')
  return c
}

const btn =
  'cursor-pointer rounded-sm border border-border-soft bg-surface-raised px-2 py-1.5 text-xs text-text-primary hover:border-primary disabled:opacity-50'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-2 border-t border-border pt-3">
      <legend className="pr-2 text-xs font-bold text-text-accent uppercase">{title}</legend>
      {children}
    </fieldset>
  )
}

/**
 * Dev panel (also in the deploy): pick a scenario, reset the db, mutate an NFT (the db emits
 * `nft.updated` through the mocked socket), drop/restore the socket, expire sessions and choose
 * the payment outcome. Everything goes through `window.__mock`; nothing touches the app state.
 */
export function MockPanel() {
  const [open, setOpen] = useState(false)
  const [scenario, setScenario] = useState(() => control().getScenario())
  const [nftId, setNftId] = useState('kurio-042')
  const [status, setStatus] = useState('')
  const [dropped, setDropped] = useState(false)
  const ids = { scenario: useId(), nft: useId(), outcome: useId() }
  const list = control().scenarios()
  const description = list.find((s) => s.name === scenario)?.description ?? ''

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  function run(label: string, fn: () => unknown) {
    try {
      const result = fn()
      if (result instanceof Promise) {
        void result
          .then(() => setStatus(`${label}: ok`))
          .catch((e: unknown) => setStatus(`${label}: ${String(e)}`))
      } else setStatus(`${label}: ok`)
    } catch (e) {
      setStatus(`${label}: ${e instanceof Error ? e.message : String(e)}`)
    }
  }

  return (
    <div className="fixed bottom-24 left-3 z-[60] font-sans md:bottom-4">
      {open ? (
        <section
          aria-label="Painel de mocks"
          className="flex max-h-[70dvh] w-[min(320px,calc(100vw-24px))] flex-col gap-3 overflow-y-auto rounded-md border border-border-soft bg-popover p-3 text-popover-foreground shadow-fab"
        >
          <header className="flex items-center justify-between">
            <h2 className="text-sm font-bold">Mocks (MSW)</h2>
            <button
              type="button"
              className="cursor-pointer rounded-full p-1 hover:bg-surface-raised"
              aria-label="Fechar painel de mocks"
              onClick={() => setOpen(false)}
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </header>

          <Section title="Cenário">
            <label htmlFor={ids.scenario} className="sr-only">
              Cenário
            </label>
            <select
              id={ids.scenario}
              className="h-9 rounded-sm border border-border-soft bg-surface-dark px-2 text-xs"
              value={scenario}
              onChange={(e) => {
                const name = e.target.value
                run(`Cenário ${name}`, () => {
                  control().setScenario(name)
                  setScenario(name)
                })
              }}
            >
              {list.map((s) => (
                <option key={s.name} value={s.name}>
                  {s.label}
                </option>
              ))}
            </select>
            <p className="text-2xs text-text-secondary">{description}</p>
            <button
              type="button"
              className={btn}
              onClick={() =>
                run('Reset', async () => {
                  await control().reset(scenario)
                  window.location.reload()
                })
              }
            >
              Resetar banco (mantém o cenário)
            </button>
          </Section>

          <Section title="NFT → nft.updated">
            <label htmlFor={ids.nft} className="text-2xs text-text-secondary">
              ID do NFT
            </label>
            <input
              id={ids.nft}
              value={nftId}
              onChange={(e) => setNftId(e.target.value.trim())}
              className="h-9 rounded-sm border border-border-soft bg-surface-dark px-2 text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                className={btn}
                onClick={() =>
                  run('Preço +10%', () => {
                    const nft = control().getNft(nftId)
                    control().updateNft(nftId, {
                      price: add(nft.price, percentOf(nft.price, 10, 2)),
                    })
                  })
                }
              >
                Preço +10%
              </button>
              <button
                type="button"
                className={btn}
                onClick={() =>
                  run('Esgotar', () => {
                    const nft = control().getNft(nftId)
                    control().updateNft(nftId, {
                      editions: nft.editions.map((e) => ({ id: e.id, available: 0 })),
                    })
                  })
                }
              >
                Esgotar
              </button>
              <button
                type="button"
                className={btn}
                onClick={() => run('Duplicado', () => control().emitDuplicate())}
              >
                Reenviar último
              </button>
              <button
                type="button"
                className={btn}
                onClick={() => run('Evento antigo', () => control().emitStale(nftId))}
              >
                Evento antigo
              </button>
            </div>
          </Section>

          <Section title="Socket e sessão">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                className={btn}
                aria-pressed={dropped}
                onClick={() =>
                  run(dropped ? 'Reconectar' : 'Derrubar', () => {
                    if (dropped) control().restoreConnection()
                    else control().dropConnection()
                    setDropped(!dropped)
                  })
                }
              >
                {dropped ? 'Restaurar socket' : 'Derrubar socket'}
              </button>
              <button
                type="button"
                className={btn}
                onClick={() => run('Expirar sessões', () => control().expireSessions())}
              >
                Expirar sessões
              </button>
            </div>
            <label htmlFor={ids.outcome} className="text-2xs text-text-secondary">
              Desfecho do pagamento
            </label>
            <select
              id={ids.outcome}
              defaultValue=""
              className="h-9 rounded-sm border border-border-soft bg-surface-dark px-2 text-xs"
              onChange={(e) => {
                const v = e.target.value as 'confirm' | 'reject' | 'hang' | ''
                run('Pagamento', () => control().setOrderOutcome(v || null))
              }}
            >
              <option value="">Do cenário</option>
              <option value="confirm">Confirmar</option>
              <option value="reject">Recusar</option>
              <option value="hang">Manter pendente</option>
            </select>
          </Section>

          <p role="status" aria-live="polite" className="min-h-4 text-2xs text-text-secondary">
            {status}
          </p>
        </section>
      ) : (
        <button
          type="button"
          aria-expanded={false}
          aria-label="Abrir painel de mocks"
          onClick={() => setOpen(true)}
          className="grid size-10 cursor-pointer place-items-center rounded-full border border-border-soft bg-popover text-text-accent shadow-fab hover:border-primary"
        >
          <FlaskConical className="size-5" aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
