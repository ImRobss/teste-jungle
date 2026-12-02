import { toast } from 'sonner'

/** Out-of-scope destinations (PLANO §2.1): never pretend they work. */
export function comingSoon(feature: string) {
  toast(`${feature}: em breve`, {
    description: 'Esta área não faz parte desta versão do marketplace.',
  })
}
