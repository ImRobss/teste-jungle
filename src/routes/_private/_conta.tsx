import { createFileRoute, Outlet } from '@tanstack/react-router'

import { AccountNav } from '@/features/account/components/account-nav'

export const Route = createFileRoute('/_private/_conta')({
  component: () => (
    <div className="container-page grid gap-8 py-6 lg:grid-cols-[310px_minmax(0,1fr)] lg:gap-7 lg:py-8">
      <AccountNav />
      <Outlet />
    </div>
  ),
})
