import { Search } from 'lucide-react'
import { useState } from 'react'

import { NftImage } from '@/features/catalog/components/nft-image'
import type { Nft } from '@/shared/contracts'
import { cn } from '@/shared/lib/utils'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/shared/ui/dialog'

/** Thumbnails beside the main artwork (below it on phones) and a zoom dialog. */
export function NftGallery({ nft }: { nft: Nft }) {
  const [index, setIndex] = useState(0)
  const current = nft.gallery[index] ?? nft.image

  return (
    <div className="flex flex-col gap-3 md:flex-row-reverse md:gap-7">
      <div className="relative min-w-0 flex-1 rounded-sm bg-surface-card max-md:overflow-hidden max-md:rounded-3xl md:p-5">
        <NftImage
          image={current}
          sizes="(min-width: 1024px) 404px, (min-width: 768px) 60vw, 92vw"
          priority
          className="aspect-square w-full object-cover md:rounded-[44px] lg:rounded-[28px]"
        />
        <Dialog>
          <DialogTrigger asChild>
            <button
              type="button"
              aria-label="Ampliar imagem"
              className="absolute top-3 right-3 grid size-9 cursor-pointer place-items-center rounded-full bg-surface-card text-text-primary hover:bg-surface-raised max-md:hidden"
            >
              <Search className="size-5" aria-hidden="true" />
            </button>
          </DialogTrigger>
          <DialogContent className="max-w-[min(640px,88dvh)]">
            <DialogTitle className="pr-10 text-lg font-bold">{nft.name}</DialogTitle>
            <DialogDescription className="sr-only">Imagem ampliada</DialogDescription>
            <NftImage image={current} sizes="640px" className="mt-4 w-full rounded-2xl" />
          </DialogContent>
        </Dialog>
      </div>

      {nft.gallery.length > 1 ? (
        <ul
          aria-label="Galeria"
          className="flex gap-3 md:w-[72px] md:shrink-0 md:flex-col md:gap-4 xl:w-[100px]"
        >
          {nft.gallery.map((image, i) => (
            <li key={i} className="max-md:w-14">
              <button
                type="button"
                aria-label={`Imagem ${i + 1} de ${nft.gallery.length}`}
                aria-current={i === index}
                onClick={() => setIndex(i)}
                className={cn(
                  'block cursor-pointer overflow-hidden rounded-md border-2 border-transparent',
                  i === index && 'border-primary',
                )}
              >
                <NftImage
                  image={image}
                  alt=""
                  sizes="100px"
                  className="aspect-square w-full object-cover"
                />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
