import type { ComponentProps } from 'react'

import type { Image } from '@/shared/contracts'

interface NftImageProps extends Omit<ComponentProps<'img'>, 'src' | 'srcSet' | 'sizes'> {
  image: Image
  sizes: string
  /** LCP candidate: eager + high priority. Everything else is lazy. */
  priority?: boolean
}

/** NFT artwork. URLs, dimensions and alt text come from the API. */
export function NftImage({ image, priority = false, alt, ...props }: NftImageProps) {
  return (
    <img
      src={image.src}
      srcSet={image.srcSet}
      width={image.width}
      height={image.height}
      alt={alt ?? image.alt}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      decoding="async"
      {...props}
    />
  )
}
