import { createFileRoute } from '@tanstack/react-router'

import { OrderPage } from '@/features/orders/components/order-page'
import { useSession } from '@/shared/session'

export const Route = createFileRoute('/_private/pedido/$orderId')({
  head: () => ({ meta: [{ title: 'Pedido · Kurio' }] }),
  component: OrderRoute,
})

function OrderRoute() {
  const { orderId } = Route.useParams()
  const { session } = useSession()
  return session ? <OrderPage key={orderId} session={session} orderId={orderId} /> : null
}
