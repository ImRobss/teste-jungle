import { Link } from '@tanstack/react-router'
import { useEffect, useState } from 'react'

import { setLogoutGuard } from '@/shared/session'
import { Button } from '@/shared/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/shared/ui/dialog'

import { readAttempt } from '../attempt'

interface Asking {
  proceed: () => void
  /** No answer said whether the order exists. */
  unanswered: boolean
  returnTo: Element | null
}

/**
 * Logging out erases the Idempotency-Key of a purchase in progress (private data does not stay on
 * the device). Without it the same cart could be bought twice, so the user decides.
 */
export function LogoutWarning({ userId }: { userId: string }) {
  const [asking, setAsking] = useState<Asking | null>(null)

  useEffect(
    () =>
      setLogoutGuard((proceed) => {
        const attempt = readAttempt(userId)
        if (!attempt) return false
        setAsking({
          proceed,
          unanswered: attempt.orderId === null,
          returnTo: document.activeElement,
        })
        return true
      }),
    [userId],
  )

  if (!asking) return null
  const { proceed, unanswered, returnTo } = asking
  const close = () => setAsking(null)
  return (
    <Dialog open onOpenChange={(open) => !open && close()}>
      <DialogContent
        onCloseAutoFocus={(e) => {
          e.preventDefault()
          if (returnTo instanceof HTMLElement) returnTo.focus()
        }}
      >
        <DialogTitle className="pr-10 text-h3 font-bold">
          Sair com uma compra em aberto?
        </DialogTitle>
        <DialogDescription className="mt-2 mb-5 text-sm text-text-secondary">
          {unanswered
            ? 'Seu último envio não teve resposta e o pedido pode já ter sido criado.'
            : 'Seu último pedido ainda está em processamento.'}{' '}
          Se você sair, este dispositivo esquece essa tentativa: comprar os mesmos itens de novo
          pode gerar um segundo pedido.
        </DialogDescription>
        <div className="flex flex-wrap gap-3">
          <Button asChild className="flex-1 font-bold">
            {/* The payment page resumes the attempt or leads to its order. */}
            <Link to="/pagamento" onClick={close}>
              Ver a compra
            </Link>
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              close()
              proceed()
            }}
          >
            Sair mesmo assim
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
