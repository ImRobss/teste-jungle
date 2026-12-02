import { cn } from '@/shared/lib/utils'
import { fieldClass } from '@/shared/ui/field-class'

/** Taller fields and buttons on phones (Figma mobile frames). */
export const authFieldClass = cn(fieldClass, 'h-[50px] rounded-lg md:h-10 md:rounded-sm')
export const authSubmitClass =
  'mt-4 h-[60px] w-full rounded-lg text-base font-bold md:mt-2 md:h-[45px] md:rounded-sm'
