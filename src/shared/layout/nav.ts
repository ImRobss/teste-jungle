import { Heart, Home, ShoppingCart, Store, User, Wallet, type LucideIcon } from 'lucide-react'

type AppPath = '/' | '/favoritos' | '/carrinho' | '/perfil' | '/carteiras'

export interface NavLinkItem {
  label: string
  to: AppPath
  hash?: string
  /** Match the path exactly (and the hash, which is always compared). */
  exact?: boolean
  icon: LucideIcon
}

export type NavItem = NavLinkItem | { label: string; comingSoon: true }

/** Header menu (Figma: Início, Mercado, Criadores, Aprenda). */
export const mainNav: NavItem[] = [
  { label: 'Início', to: '/', exact: true, icon: Home },
  { label: 'Mercado', to: '/', hash: 'catalogo', icon: Store },
  { label: 'Criadores', comingSoon: true },
  { label: 'Aprenda', comingSoon: true },
]

/** Extra destinations shown in the mobile drawer. */
export const accountNav: NavLinkItem[] = [
  { label: 'Favoritos', to: '/favoritos', icon: Heart },
  { label: 'Carrinho', to: '/carrinho', icon: ShoppingCart },
  { label: 'Perfil', to: '/perfil', icon: User },
  { label: 'Carteiras', to: '/carteiras', icon: Wallet },
]

export function isComingSoon(item: NavItem): item is { label: string; comingSoon: true } {
  return 'comingSoon' in item
}
