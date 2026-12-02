import { Link, useLocation } from '@tanstack/react-router'
import { LogIn, User } from 'lucide-react'

import { useSession } from '@/shared/session'
import { Button } from '@/shared/ui/button'

/** Pages that are not worth coming back to. */
const NO_RETURN = ['/login', '/cadastro']

/** "Entrar" for visitors (comes back to the current page); the account once logged in. */
export function AccountLink({ className, onClick }: { className?: string; onClick?: () => void }) {
  const { session } = useSession()
  const redirect = useLocation({
    select: (l) => (l.href === '/' || NO_RETURN.includes(l.pathname) ? undefined : l.href),
  })
  return (
    <Button asChild size="sm" className={className}>
      {session ? (
        <Link
          to="/perfil"
          onClick={onClick}
          aria-label={`Minha conta, ${session.user.displayName}`}
        >
          {session.user.avatarUrl ? (
            <img
              src={session.user.avatarUrl}
              alt=""
              width={20}
              height={20}
              className="size-5 rounded-full object-cover"
            />
          ) : (
            <User className="size-5" aria-hidden="true" />
          )}
          <span className="max-w-32 truncate">{session.user.displayName}</span>
        </Link>
      ) : (
        <Link to="/login" search={{ redirect }} onClick={onClick}>
          <LogIn className="size-5" aria-hidden="true" />
          Entrar
        </Link>
      )}
    </Button>
  )
}
