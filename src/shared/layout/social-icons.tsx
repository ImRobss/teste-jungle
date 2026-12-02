import { brandPaths } from './brand-paths'

interface IconProps {
  className?: string
}

function BrandIcon({ path, className }: { path: string } & IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
      <path d={path} />
    </svg>
  )
}

export function FacebookIcon(props: IconProps) {
  return <BrandIcon path={brandPaths.facebook} {...props} />
}

export function InstagramIcon(props: IconProps) {
  return <BrandIcon path={brandPaths.instagram} {...props} />
}

export function XIcon(props: IconProps) {
  return <BrandIcon path={brandPaths.x} {...props} />
}

export function YouTubeIcon(props: IconProps) {
  return <BrandIcon path={brandPaths.youtube} {...props} />
}

/** simple-icons no longer ships LinkedIn; minimal "in" mark drawn by hand. */
export function LinkedInIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
      <rect x="3" y="9" width="4" height="12" rx="0.5" />
      <circle cx="5" cy="5" r="2.25" />
      <path d="M10 9h3.8v1.7c.6-1.1 2-2 3.9-2 3.2 0 4.3 2 4.3 5.3V21h-4v-6.2c0-1.6-.4-2.7-1.9-2.7-1.6 0-2.1 1.2-2.1 2.8V21h-4z" />
    </svg>
  )
}
