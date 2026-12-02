/** Bearer token of the current session. The only place that touches its storage key. */
const TOKEN_KEY = 'kurio:session:token'

let memory: string | null = null

export const sessionToken = {
  get(): string | null {
    try {
      return localStorage.getItem(TOKEN_KEY)
    } catch {
      return memory
    }
  },
  set(token: string) {
    memory = token
    try {
      localStorage.setItem(TOKEN_KEY, token)
    } catch {
      // Storage blocked: the session lasts until the page is closed.
    }
  },
  clear() {
    memory = null
    try {
      localStorage.removeItem(TOKEN_KEY)
    } catch {
      // ignore
    }
  },
  /** Another tab changed the token (`storage` events never fire in the tab that wrote). */
  onExternalChange(listener: () => void): () => void {
    const onStorage = (e: StorageEvent) => {
      // `key: null` = the whole storage was cleared.
      if (e.key === null || (e.key === TOKEN_KEY && e.oldValue !== e.newValue)) listener()
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  },
}
