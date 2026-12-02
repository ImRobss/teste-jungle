const PROBE_ORIGIN = 'https://in-app.invalid'

/**
 * True for in-app paths only. Resolved by the URL parser itself, so whatever it normalises
 * (`//x`, `/\x`, tabs and line breaks) cannot smuggle another origin.
 */
export function isSafeRedirect(path: string): boolean {
  if (!path.startsWith('/')) return false
  try {
    return new URL(path, PROBE_ORIGIN).origin === PROBE_ORIGIN
  } catch {
    return false
  }
}
