import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

// Custom theme tokens from src/index.css. tailwind-merge only knows the default scale:
// without this it treats `text-h1` as a color (dropped next to `text-primary`) and does not
// let `rounded-card` override `rounded-md`. Add every new size/radius/shadow token here.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ['2xs', 'h1', 'h2', 'h3', 'display', 'display-sm'],
      radius: ['card'],
      shadow: ['fab'],
    },
  },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
