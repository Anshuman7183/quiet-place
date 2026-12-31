import { useSyncExternalStore } from 'react'

/**
 * The code that turns the assistant on. The owner gives it to adults. It stays in this
 * browser until somebody removes it. If the browser blocks storage, it is remembered
 * until the page is closed.
 */
const NAME = 'access-code'

let code: string | null = null // for a browser that blocks storage
const listeners = new Set<() => void>()

export function readAccessCode(): string | null {
  try {
    return localStorage.getItem(NAME) || code
  } catch {
    return code
  }
}

/** Null removes it. */
export function writeAccessCode(next: string | null): void {
  code = null
  try {
    if (next) localStorage.setItem(NAME, next)
    else localStorage.removeItem(NAME)
  } catch {
    code = next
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

export const useAccessCode = () =>
  useSyncExternalStore(subscribe, readAccessCode, () => null)
