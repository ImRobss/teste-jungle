/** Returns true when it took over: it asks the user and calls `proceed` (or does not). */
export type LogoutGuard = (proceed: () => void) => boolean

let guard: LogoutGuard | null = null

/** Lets a feature ask before the session (and its private storage) goes away. One at a time. */
export function setLogoutGuard(next: LogoutGuard) {
  guard = next
  return () => {
    if (guard === next) guard = null
  }
}

export function askBeforeLogout(proceed: () => void) {
  if (!guard?.(proceed)) proceed()
}
