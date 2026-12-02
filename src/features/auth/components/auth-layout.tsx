import { Link, Outlet, useLocation, useSearch } from '@tanstack/react-router'
import { useRef, type ReactNode } from 'react'

import { HomePage } from '@/features/catalog/components/home-page'
import { FacebookIcon } from '@/shared/layout/social-icons'
import { comingSoon } from '@/shared/lib/coming-soon'
import { Button } from '@/shared/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/shared/ui/dialog'

import { useCloseAuth } from '../hooks'
import { GoogleIcon } from './google-icon'

const tabClass =
  'px-2 text-h3 font-medium text-text-primary hover:text-text-accent data-[status=active]:text-text-accent'

/** Modal over the home (full screen on phones), with one URL per form. */
export function AuthLayout() {
  const search = useSearch({ from: '/_auth' })
  const isLogin = useLocation({ select: (l) => l.pathname === '/login' })
  const close = useCloseAuth()
  const contentRef = useRef<HTMLDivElement>(null)

  return (
    <>
      <div className="hidden md:block">
        <HomePage />
      </div>
      <Dialog open onOpenChange={(open) => !open && close()}>
        <DialogContent
          ref={contentRef}
          onOpenAutoFocus={(e) => {
            const input = contentRef.current?.querySelector('input')
            if (!input) return
            e.preventDefault()
            input.focus()
          }}
          onCloseAutoFocus={(e) => {
            // Opened by a URL, not by a trigger: continue from the page content.
            e.preventDefault()
            document.getElementById('conteudo')?.focus()
          }}
          className="h-dvh max-h-dvh w-full max-w-none rounded-none bg-background px-7 py-10 md:h-auto md:max-h-[92dvh] md:w-[500px] md:rounded-md md:border-b-[10px] md:border-primary md:bg-surface-card md:px-0 md:pt-11 md:pb-12"
        >
          <p className="mt-20 text-center text-display-sm font-bold tracking-[0.08em] md:hidden">
            KURIO
          </p>
          <DialogTitle className="mt-20 text-center text-lg font-bold md:sr-only">
            {isLogin ? 'Entrar' : 'Criar perfil de colecionador'}
          </DialogTitle>

          <nav aria-label="Acesso" className="hidden justify-center md:flex">
            <Link to="/login" search={search} className={tabClass} replace>
              Entrar
            </Link>
            <span aria-hidden="true" className="my-0.5 w-px bg-primary" />
            <Link to="/cadastro" search={search} className={tabClass} replace>
              Criar conta
            </Link>
          </nav>
          <DialogDescription className="sr-only text-center text-xs md:not-sr-only md:mx-auto md:mt-9 md:mb-6 md:max-w-[420px]">
            {isLogin
              ? 'Entre para gerenciar sua carteira, coleção e perfil de criador.'
              : 'Crie seu perfil de colecionador e conecte uma carteira quando quiser.'}
          </DialogDescription>

          <div className="mt-8 md:mt-0 md:px-20">
            <Outlet />
          </div>

          <div className="mt-10 flex items-center gap-3 text-xs md:mt-6">
            <span aria-hidden="true" className="h-px flex-1 bg-border" />
            Ou continue com
            <span aria-hidden="true" className="h-px flex-1 bg-border" />
          </div>
          <div className="mt-3 flex flex-col gap-4 md:gap-3 md:px-20">
            <SocialButton name="Google" icon={<GoogleIcon className="size-5" />} />
            <SocialButton
              name="Facebook"
              icon={<FacebookIcon className="size-5 text-logo-facebook" />}
            />
          </div>

          <p className="mt-10 text-center text-sm text-text-secondary md:hidden">
            {isLogin ? 'Novo na Kurio? ' : 'Já tem uma conta? '}
            <Link
              to={isLogin ? '/cadastro' : '/login'}
              search={search}
              replace
              className="underline underline-offset-4"
            >
              {isLogin ? 'Crie uma conta' : 'Entre'}
            </Link>
          </p>
        </DialogContent>
      </Dialog>
    </>
  )
}

function SocialButton({ name, icon }: { name: string; icon: ReactNode }) {
  return (
    <Button
      type="button"
      variant="ghost"
      className="w-full border border-border text-xs text-text-secondary"
      onClick={() => comingSoon(`Continuar com ${name}`)}
    >
      {icon}
      Continuar com {name}
    </Button>
  )
}
