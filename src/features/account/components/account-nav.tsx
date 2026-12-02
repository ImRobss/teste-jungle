import { Link } from '@tanstack/react-router'
import {
  CircleAlert,
  Download,
  Heart,
  LogOut,
  MapPin,
  ShoppingCart,
  TrendingUp,
  User,
  type LucideIcon,
} from 'lucide-react'

import { comingSoon } from '@/shared/lib/coming-soon'
import { useLogout } from '@/shared/session'

interface Item {
  label: string
  icon: LucideIcon
  /** Without a path: out of scope ("em breve"). */
  to?: '/perfil' | '/carteiras' | '/favoritos'
}

const items: Item[] = [
  { label: 'Dados do perfil', to: '/perfil', icon: User },
  { label: 'Carteiras', to: '/carteiras', icon: MapPin },
  { label: 'Atividade', icon: ShoppingCart },
  { label: 'Lista de interesse', to: '/favoritos', icon: Heart },
  { label: 'Ofertas', icon: TrendingUp },
  { label: 'Arquivos baixados', icon: Download },
  { label: 'Suporte', icon: CircleAlert },
]

const rowClass =
  'flex h-11 w-full cursor-pointer items-center gap-3 border-b-4 border-transparent px-3 text-sm whitespace-nowrap text-text-accent transition-colors hover:bg-surface-raised data-[status=active]:border-primary lg:h-[45px] lg:border-b-0 lg:border-l-[6px]'

/** Figma "Meu perfil" sidebar; a horizontal strip below `lg` (no mobile frame). */
export function AccountNav() {
  const { logout, pending } = useLogout()
  return (
    <nav aria-label="Minha conta" className="min-w-0 self-start bg-surface-card lg:pt-3.5 lg:pb-2">
      <p className="hidden px-2.5 pb-1 text-lg font-bold lg:block">Meu perfil</p>
      <ul className="flex overflow-x-auto lg:block">
        {items.map(({ label, to, icon: Icon }) => (
          <li key={label} className="shrink-0">
            {to ? (
              <Link to={to} className={rowClass}>
                <Icon className="size-[18px] shrink-0" aria-hidden="true" />
                {label}
              </Link>
            ) : (
              <button type="button" className={rowClass} onClick={() => comingSoon(label)}>
                <Icon className="size-[18px] shrink-0" aria-hidden="true" />
                {label}
              </button>
            )}
          </li>
        ))}
        <li className="shrink-0 lg:border-t lg:border-border-soft">
          <button type="button" className={rowClass} disabled={pending} onClick={logout}>
            <LogOut className="size-[18px] shrink-0" aria-hidden="true" />
            <span className="font-bold">{pending ? 'Saindo…' : 'Sair'}</span>
          </button>
        </li>
      </ul>
    </nav>
  )
}
