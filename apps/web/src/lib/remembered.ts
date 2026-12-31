import { useSyncExternalStore } from 'react'

/**
 * One word that this browser remembers until somebody removes it. If the browser
 * blocks storage, it is remembered until the page is closed.
 */
export function remember(name: string) {
  let word: string | null = null // for a browser that blocks storage
  const listeners = new Set<() => void>()

  function read(): string | null {
    try {
      return localStorage.getItem(name) || word
    } catch {
      return word
    }
  }
  /** Null removes it. */
  function write(next: string | null): void {
    word = null
    try {
      if (next) localStorage.setItem(name, next)
      else localStorage.removeItem(name)
    } catch {
      word = next
    }
    listeners.forEach((listener) => listener())
  }
  function subscribe(listener: () => void) {
    listeners.add(listener)
    addEventListener('storage', listener)
    return () => {
      listeners.delete(listener)
      removeEventListener('storage', listener)
    }
  }
  const useIt = () => useSyncExternalStore(subscribe, read, () => null)
  return { read, write, useIt }
}

/** The code for the assistant, if the owner has set one. */
export const accessCode = remember('access-code')
/** "yes" from somebody of 18 or older who wants the assistant, or "no". */
export const consent = remember('assistant')
