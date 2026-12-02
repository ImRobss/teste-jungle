import { Link } from '@tanstack/react-router'
import { Heart, Home, ScanLine, ShoppingCart, User, type LucideIcon } from 'lucide-react'

import { comingSoon } from '@/shared/lib/coming-soon'

interface Tab {
  label: string
  to: '/' | '/favoritos' | '/carrinho' | '/perfil'
  Icon: LucideIcon
}

const left: Tab[] = [
  { label: 'Início', to: '/', Icon: Home },
  { label: 'Favoritos', to: '/favoritos', Icon: Heart },
]
const right: Tab[] = [
  { label: 'Carrinho', to: '/carrinho', Icon: ShoppingCart },
  { label: 'Perfil', to: '/perfil', Icon: User },
]

function TabLink({ label, to, Icon }: Tab) {
  return (
    <li className="flex flex-1 justify-center">
      <Link
        to={to}
        activeOptions={{ exact: to === '/' }}
        className="grid size-12 place-items-center rounded-full text-text-secondary transition-colors hover:text-text-primary data-[status=active]:text-primary data-[status=active]:[&_svg]:fill-current"
        aria-label={label}
      >
        <Icon className="size-6" aria-hidden="true" strokeWidth={2} />
      </Link>
    </li>
  )
}

/**
 * Figma mobile navigation: bottom tab bar (Início, Favoritos, central scan button,
 * Carrinho, Perfil) with a notch around the raised scan button. Scanning is out of
 * scope, so the button shows an "em breve" toast. Hidden from `md` up.
 */
export function MobileTabBar() {
  return (
    <nav
      aria-label="Navegação rápida"
      className="fixed inset-x-0 bottom-0 z-40 md:hidden"
      data-testid="mobile-tab-bar"
    >
      <div className="relative mx-auto max-w-[480px]">
        <button
          type="button"
          onClick={() => comingSoon('Escanear NFT')}
          aria-label="Escanear NFT"
          className="absolute -top-7 left-1/2 z-10 grid size-16 -translate-x-1/2 cursor-pointer place-items-center rounded-full bg-gradient-to-b from-primary-light to-primary-dark text-primary-foreground shadow-fab"
        >
          <ScanLine className="size-7" aria-hidden="true" />
        </button>
        <ul className="flex h-[72px] items-center rounded-t-[32px] bg-surface-card [mask-image:radial-gradient(circle_42px_at_50%_0,transparent_41px,black_42px)] px-6 pb-[env(safe-area-inset-bottom)]">
          {left.map((tab) => (
            <TabLink key={tab.label} {...tab} />
          ))}
          <li className="w-20 shrink-0" aria-hidden="true" />
          {right.map((tab) => (
            <TabLink key={tab.label} {...tab} />
          ))}
        </ul>
      </div>
    </nav>
  )
}
