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
}
