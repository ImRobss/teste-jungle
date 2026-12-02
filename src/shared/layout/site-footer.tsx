import { Link } from '@tanstack/react-router'
import { BellRing, Palette, ShieldCheck, type LucideIcon } from 'lucide-react'
import type { SyntheticEvent } from 'react'

import type { Collection } from '@/shared/contracts'
import { comingSoon } from '@/shared/lib/coming-soon'
import { cn } from '@/shared/lib/utils'

import { FacebookIcon, InstagramIcon, LinkedInIcon, XIcon, YouTubeIcon } from './social-icons'

const socialLinks = [
  { label: 'Facebook', href: 'https://www.facebook.com/', Icon: FacebookIcon },
  { label: 'Instagram', href: 'https://www.instagram.com/', Icon: InstagramIcon },
  { label: 'X (Twitter)', href: 'https://x.com/', Icon: XIcon },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/', Icon: LinkedInIcon },
  { label: 'YouTube', href: 'https://www.youtube.com/', Icon: YouTubeIcon },
]

// Figma shows letters (W/C/D) in the circles, which look like missing icon glyphs.
// Using lucide icons instead (registered as a Figma deviation).
const highlights: { title: string; text: string; Icon: LucideIcon }[] = [
  {
    title: 'Segurança da carteira',
    text: 'Proteja sua carteira e colecione arte digital verificada com confiança.',
    Icon: ShieldCheck,
  },
  {
    title: 'Criadores em destaque',
    text: 'Conheça artistas, estúdios e comunidades que moldam a cultura digital na rede.',
    Icon: Palette,
  },
  {
    title: 'Alertas de lançamentos',
    text: 'Receba calendários de cunhagem, novidades de listas de acesso e análises do mercado.',
    Icon: BellRing,
  },
]

const collections: { label: string; slug: Collection }[] = [
  { label: 'Arte digital', slug: 'arte-digital' },
  { label: 'Fotografia', slug: 'fotografia' },
  { label: 'Música', slug: 'musica' },
  { label: 'Arte 3D', slug: 'arte-3d' },
  { label: 'Utilidade', slug: 'utilidade' },
]

const linkClass =
  'text-left text-sm text-text-primary transition-colors hover:text-text-accent cursor-pointer'

function SoonLink({ label }: { label: string }) {
  return (
    <button type="button" className={linkClass} onClick={() => comingSoon(label)}>
      {label}
    </button>
  )
}

function ColumnTitle({ children }: { children: string }) {
  return <h2 className="text-lg font-bold text-text-primary">{children}</h2>
}

export function SiteFooter() {
  function onSubscribe(event: SyntheticEvent<HTMLFormElement, SubmitEvent>) {
    event.preventDefault()
    comingSoon('Newsletter')
  }

  return (
    <footer className="container-page mt-16 pb-28 md:mt-24 md:pb-6" data-testid="site-footer">
      <div className="bg-surface-card">
        {/* Highlights + newsletter */}
        <div className="grid gap-8 px-6 py-8 sm:grid-cols-2 md:px-8 lg:grid-cols-4 lg:gap-0 lg:px-0 lg:py-8">
          {highlights.map(({ title, text, Icon }, index) => (
            <section
              key={title}
              className={cn(
                'flex flex-col gap-3 lg:px-12',
                index > 0 && 'lg:border-l lg:border-primary lg:px-[17px]',
                index === 0 && 'lg:pr-[17px] lg:pl-12',
              )}
            >
              <span className="grid size-[74px] place-items-center rounded-full bg-primary text-primary-foreground">
                <Icon className="size-8" aria-hidden="true" strokeWidth={1.75} />
              </span>
              <h2 className="text-base font-bold text-text-primary">{title}</h2>
              <p className="text-sm leading-[22px] text-text-secondary">{text}</p>
            </section>
          ))}

          <section className="flex flex-col gap-3 lg:border-l lg:border-primary lg:pr-6 lg:pl-[17px]">
            <h2 className="text-base leading-tight font-bold text-text-primary">
              Antecipe-se ao próximo lançamento
            </h2>
            <form className="flex" onSubmit={onSubscribe}>
              <label htmlFor="newsletter-email" className="sr-only">
                Seu e-mail
              </label>
              <input
                id="newsletter-email"
                type="email"
                required
                autoComplete="email"
                placeholder="digite seu e-mail..."
                className="h-10 min-w-0 flex-1 rounded-l-sm bg-surface-dark px-3 text-sm text-text-primary placeholder:text-text-secondary/80"
              />
              <button
                type="submit"
                className="h-10 cursor-pointer rounded-r-sm bg-primary px-3 text-base font-bold text-primary-foreground hover:bg-primary-light"
              >
                Enviar
              </button>
            </form>
            <p className="text-xs leading-[22px] text-text-secondary">
              Receba lançamentos selecionados, histórias de criadores e novidades do mercado.
            </p>
          </section>
        </div>

        {/* Brand band */}
        <div className="grid gap-4 bg-surface-dark px-6 py-6 text-sm sm:grid-cols-2 md:px-8 lg:grid-cols-4 lg:py-[22px]">
          <Link
            to="/"
            className="self-center text-sm font-bold tracking-[0.08em] text-text-primary uppercase"
          >
            Kurio
          </Link>
          <p className="leading-[22px] text-text-primary">
            Feito para colecionadores, <br className="hidden lg:block" />
            criadores e cultura
          </p>
          <a
            href="mailto:contato@email.com"
            className="self-center text-text-primary hover:text-text-accent"
          >
            contato@email.com
          </a>
          <a
            href="tel:+551140028922"
            className="self-center text-text-primary hover:text-text-accent"
          >
            +55 11 4002 8922
          </a>
        </div>

        {/* Link columns */}
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 px-6 py-8 md:px-8 lg:grid-cols-4">
          <nav aria-labelledby="footer-profile" className="flex flex-col gap-3">
            <h2 id="footer-profile" className="text-lg font-bold text-text-primary">
              Meu perfil
            </h2>
            <ul className="flex flex-col gap-2">
              <li>
                <Link to="/perfil" className={linkClass}>
                  Meu perfil
                </Link>
              </li>
              <li>
                <Link to="/favoritos" className={linkClass}>
                  Lista de interesse
                </Link>
              </li>
              {['Minha coleção', 'Atividade', 'Estúdio do criador'].map((label) => (
                <li key={label}>
                  <SoonLink label={label} />
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-labelledby="footer-help" className="flex flex-col gap-3">
            <h2 id="footer-help" className="text-lg font-bold text-text-primary">
              Central de ajuda
            </h2>
            <ul className="flex flex-col gap-2">
              {[
                'Central de ajuda',
                'Como comprar NFTs',
                'Carteira e segurança',
                'Política do mercado',
                'Denunciar item',
              ].map((label) => (
                <li key={label}>
                  <SoonLink label={label} />
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-labelledby="footer-collections" className="flex flex-col gap-3">
            <h2 id="footer-collections" className="text-lg font-bold text-text-primary">
              Coleções
            </h2>
            <ul className="flex flex-col gap-2">
              {collections.map(({ label, slug }) => (
                <li key={slug}>
                  <Link
                    to="/"
                    search={{ collections: [slug] }}
                    hash="catalogo"
                    className={linkClass}
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex flex-col gap-3">
            <ColumnTitle>Redes sociais</ColumnTitle>
            <ul className="flex flex-wrap gap-2">
              {socialLinks.map(({ label, href, Icon }) => (
                <li key={label}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${label} (abre em nova aba)`}
                    className="grid size-8 place-items-center rounded-sm border border-primary text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
                  >
                    <Icon className="size-4" />
                  </a>
                </li>
              ))}
            </ul>

            <h2 className="mt-3 text-lg font-bold text-text-primary">Carteiras compatíveis</h2>
            <p className="w-fit rounded-sm border border-border-soft bg-surface-dark px-2.5 py-1.5 text-2xs font-bold tracking-wide text-text-accent uppercase">
              MetaMask <span aria-hidden="true">·</span> WalletConnect{' '}
              <span aria-hidden="true">·</span> Coinbase
            </p>
          </div>
        </div>
      </div>

      <p className="py-5 text-center text-xs text-text-primary">
        © 2026 Kurio. Propriedade digital para todos.
      </p>
    </footer>
  )
}
