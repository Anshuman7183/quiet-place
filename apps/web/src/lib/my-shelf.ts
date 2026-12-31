import { useSyncExternalStore } from 'react'

/**
 * The books that somebody saved. Only their ids are kept, only in this browser, and
 * the last one saved comes first. Other tabs follow, because the browser tells them.
 */
const NAME = 'shelf'
const EMPTY: number[] = []

/** One line at the bottom of the page, after a press that needs words. */
export type Note = { text: string; undo?: () => void }

let text: string | null = null // what the browser holds, to notice a change
let shelf = EMPTY
let note: Note | null = null
const listeners = new Set<() => void>()
const tell = () => listeners.forEach((listener) => listener())

/** Whatever stands there, only real ids come out, and each one once. */
export function parseShelf(stored: string | null): number[] {
  try {
    const list: unknown = JSON.parse(stored ?? '[]')
    if (!Array.isArray(list)) return EMPTY
    const isId = (id: unknown): id is number =>
      Number.isInteger(id) && Number(id) > 0 && Number(id) <= 2_147_483_647
    return [...new Set(list.filter(isId))]
  } catch {
    return EMPTY
  }
}

/** Null if the browser blocks storage. */
export function readShelf(): number[] | null {
  try {
    const stored = localStorage.getItem(NAME)
    if (stored !== text) {
      text = stored
      shelf = parseShelf(stored)
    }
    return shelf
  } catch {
    return null
  }
}

/** False if the browser blocks storage. */
export function writeShelf(ids: number[]): boolean {
  try {
    if (ids.length > 0) localStorage.setItem(NAME, JSON.stringify(ids))
    else localStorage.removeItem(NAME)
  } catch {
    return false
  }
  tell()
  return true
}

export function say(next: Note | null): void {
  note = next
  tell()
}

/** Puts a book on the shelf, or takes it off again. */
export function toggleBook(id: number, title: string): void {
  const before = readShelf() ?? EMPTY
  const isOn = before.includes(id)
  const after = isOn ? before.filter((other) => other !== id) : [id, ...before]
  if (!writeShelf(after))
    return say({
      text: 'Your browser doesn’t let this site save anything, so the book is not on your shelf. Everything else works.',
    })
  if (!isOn) return say(null) // the button and the number say enough
  say({
    text: `“${title}” is off your shelf.`,
    undo: () => {
      const now = readShelf() ?? EMPTY
      const place = before.indexOf(id)
      writeShelf(
        now.includes(id)
          ? now
          : [...now.slice(0, place), id, ...now.slice(place)],
      )
      say(null)
    },
  })
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  addEventListener('storage', listener)
  return () => {
    listeners.delete(listener)
    removeEventListener('storage', listener)
  }
}

/** Empty on the server, null if the browser blocks storage. */
export const useShelf = () =>
  useSyncExternalStore(subscribe, readShelf, () => EMPTY)

export const useIsOnShelf = (id: number) =>
  useSyncExternalStore(
    subscribe,
    () => readShelf()?.includes(id) ?? false,
    () => false,
  )

export const useNote = () =>
  useSyncExternalStore(
    subscribe,
    () => note,
    () => null,
  )
