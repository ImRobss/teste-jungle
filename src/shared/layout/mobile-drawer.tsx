import { Link } from '@tanstack/react-router'
import { LogOut, Menu } from 'lucide-react'
import { useState } from 'react'

import { comingSoon } from '@/shared/lib/coming-soon'
import { cn } from '@/shared/lib/utils'
import { useLogout, useSession } from '@/shared/session'
import { Button } from '@/shared/ui/button'
import { Separator } from '@/shared/ui/separator'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/shared/ui/sheet'

import { AccountLink } from './account-link'
import { accountNav, isComingSoon, mainNav, type NavLinkItem } from './nav'

const rowClass =
  'flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-md px-3 text-base text-text-primary transition-colors hover:bg-surface-raised data-[status=active]:bg-surface-raised data-[status=active]:font-bold data-[status=active]:text-text-accent'

/**
 * Mobile/tablet navigation (< lg). Radix Dialog provides the focus trap, Esc to close,
 * scroll lock and focus return to the trigger. Closes itself on navigation.
 */
export function MobileDrawer() {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  const { session } = useSession()
  const { logout, pending } = useLogout()

  const links: NavLinkItem[] = [
    ...mainNav.filter((item): item is NavLinkItem => !isComingSoon(item)),
    ...accountNav,
  ]
  const soon = mainNav.filter(isComingSoon)

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="rounded-full lg:hidden"
          aria-label="Abrir menu"
        >
          <Menu className="size-6" aria-hidden="true" />
        </Button>
      </SheetTrigger>

      <SheetContent
        side="right"
        className="w-[min(320px,85vw)] gap-0 p-0"
        data-testid="mobile-drawer"
      >
        <SheetHeader className="border-b border-border px-6 py-5">
          <SheetTitle className="text-sm font-bold tracking-[0.08em] uppercase">Kurio</SheetTitle>
          <SheetDescription className="text-xs">Menu de navegação</SheetDescription>
        </SheetHeader>

        <nav aria-label="Menu" className="flex-1 overflow-y-auto px-3 py-4">
          <ul className="flex flex-col gap-1">
            {links.map(({ label, to, icon: Icon, hash, exact }) => (
              <li key={label}>
                <Link
                  to={to}
                  hash={hash ?? ''}
                  activeOptions={{ exact: exact ?? false, includeHash: true, includeSearch: false }}
                  className={rowClass}
                  onClick={close}
                >
                  <Icon className="size-5 shrink-0" aria-hidden="true" />
                  {label}
                </Link>
              </li>
            ))}
          </ul>

          <Separator className="my-4" />

          <ul className="flex flex-col gap-1">
            {soon.map(({ label }) => (
              <li key={label}>
                <button
                  type="button"
                  className={cn(rowClass, 'text-text-secondary')}
                  onClick={() => {
                    close()
                    comingSoon(label)
                  }}
                >
                  {label}
                  <span className="ml-auto rounded-full border border-border-soft px-2 py-0.5 text-2xs uppercase">
                    em breve
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex flex-col gap-2 border-t border-border p-4">
          <AccountLink className="h-10 w-full text-sm" onClick={close} />
          {session ? (
            <Button
              variant="outline"
              disabled={pending}
              onClick={() => {
                close()
                logout()
              }}
            >
              <LogOut className="size-5" aria-hidden="true" />
              {pending ? 'Saindo…' : 'Sair'}
            </Button>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  )
}
