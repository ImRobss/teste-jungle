import { createFileRoute } from '@tanstack/react-router'

import { CheckoutPage } from '@/features/checkout/components/checkout-page'
import { useSession } from '@/shared/session'

export const Route = createFileRoute('/_private/pagamento')({
  head: () => ({ meta: [{ title: 'Pagamento · Kurio' }] }),
  component: CheckoutRoute,
})

function CheckoutRoute() {
  const { session } = useSession()
  return session ? <CheckoutPage session={session} /> : null
}
