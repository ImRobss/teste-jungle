import { Link } from '@tanstack/react-router'
import { LogIn, Search } from 'lucide-react'

import { comingSoon } from '@/shared/lib/coming-soon'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'

import { CartLink } from './cart-link'
import { Logo } from './logo'
import { MobileDrawer } from './mobile-drawer'
import { isComingSoon, mainNav } from './nav'

const navItemClass = cn(
  'relative flex h-full cursor-pointer items-center px-1 text-base text-text-primary transition-colors hover:text-text-accent',
  // Active underline sits on the header divider (Figma: 3px orange bar under "Início").
  'after:absolute after:inset-x-0 after:-bottom-px after:h-[3px] after:rounded-full after:bg-transparent data-[status=active]:font-medium data-[status=active]:text-text-accent data-[status=active]:after:bg-primary',
)

/**
 * Figma "Header With Divider": logo left, centered menu, search/cart/Entrar right,
 * 1px divider. The menu is vertically centered with the logo (fixes a known Figma
 * misalignment, see FIGMA.md). Below `lg` the menu moves into <MobileDrawer>.
 */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 bg-background/90 backdrop-blur supports-backdrop-filter:bg-background/75">
      <div className="container-page">
        <div className="flex h-16 items-center gap-2 border-b border-border-soft lg:grid lg:h-[68px] lg:grid-cols-[1fr_auto_1fr] lg:gap-4">
          <Logo className="justify-self-start" />

          <nav aria-label="Principal" className="hidden h-full lg:block">
            <ul className="flex h-full items-stretch gap-10">
              {mainNav.map((item) => (
                <li key={item.label} className="flex">
                  {isComingSoon(item) ? (
                    <button
                      type="button"
                      className={navItemClass}
                      onClick={() => comingSoon(item.label)}
                    >
                      {item.label}
                    </button>
                  ) : (
                    <Link
                      to={item.to}
                      hash={item.hash ?? ''}
                      activeOptions={{
                        exact: item.exact ?? false,
                        includeHash: true,
                        includeSearch: false,
                      }}
                      className={navItemClass}
                    >
                      {item.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>

          <div className="ml-auto flex items-center gap-1 sm:gap-2 lg:ml-0 lg:gap-4 lg:justify-self-end">
            <Link
              to="/"
              hash="busca"
              aria-label="Buscar NFTs"
              className="grid size-10 place-items-center rounded-full text-text-primary transition-colors hover:text-text-accent"
            >
              <Search className="size-6" aria-hidden="true" strokeWidth={1.75} />
            </Link>
            <CartLink />
            <Button asChild size="sm" className="hidden h-[34px] px-3 text-base lg:inline-flex">
              <Link to="/login">
                <LogIn className="size-5" aria-hidden="true" />
                Entrar
              </Link>
            </Button>
            <MobileDrawer />
          </div>
        </div>
      </div>
    </header>
  )
}
