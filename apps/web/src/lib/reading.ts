import { useSyncExternalStore } from 'react'

/**
 * Where somebody is in each book, and how they like to read. Both stay in this
 * browser. If it blocks storage, reading works and nothing is remembered.
 */
export type Place = {
  block: number // the number of the first block on the screen
  share: number | null // percent of the book, once its length is known
  at: number // when, to put the last one first
}
export type Places = Record<string, Place>

export const THEMES = ['day', 'sepia', 'evening', 'night'] as const
export const SPACINGS = ['close', 'normal', 'wide'] as const
export const WIDTHS = ['narrow', 'normal', 'wide'] as const
export const SMALLEST = 16
export const LARGEST = 32
export type Look = {
  theme: (typeof THEMES)[number] | null // null follows the light of the site
  size: number // in pixels at the normal size of the browser
  spacing: (typeof SPACINGS)[number]
  width: (typeof WIDTHS)[number]
}
export const FIRST_LOOK: Look = {
  theme: null,
  size: 20,
  spacing: 'normal',
  width: 'normal',
}

const MOST_BOOKS = 60
const NOWHERE: Places = {}

function parseJson(text: string | null): Record<string, unknown> {
  try {
    const value: unknown = JSON.parse(text ?? '{}')
    return value && typeof value === 'object' && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {}
  } catch {
    return {}
  }
}

const isNumber = (value: unknown, most: number): value is number =>
  typeof value === 'number' && value >= 0 && value <= most

/** Whatever stands there, only real places come out. */
export function parsePlaces(text: string | null): Places {
  const places = Object.entries(parseJson(text)).flatMap(([id, value]) => {
    const { block, share, at } = (value ?? {}) as Record<string, unknown>
    return /^[1-9]\d{0,9}$/.test(id) &&
      isNumber(block, 1e7) &&
      isNumber(at, 1e15)
      ? [[id, { block, share: isNumber(share, 100) ? share : null, at }]]
      : []
  })
  return Object.fromEntries(places) as Places
}

export function parseLook(text: string | null): Look {
  const { theme, size, spacing, width } = parseJson(text)
  const one = <T>(list: readonly T[], value: unknown, other: T): T =>
    list.find((known) => known === value) ?? other
  return {
    theme: one<Look['theme']>(THEMES, theme, null),
    size: isNumber(size, LARGEST) && size >= SMALLEST ? size : FIRST_LOOK.size,
    spacing: one(SPACINGS, spacing, FIRST_LOOK.spacing),
    width: one(WIDTHS, width, FIRST_LOOK.width),
  }
}

/** The books that somebody has begun, the last one first. */
export const begunBooks = (places: Places): number[] =>
  Object.entries(places)
    .filter(([, { share }]) => share === null || share < 100)
    .sort(([, a], [, b]) => b.at - a.at)
    .map(([id]) => Number(id))

const listeners = new Set<() => void>()
function subscribe(listener: () => void) {
  listeners.add(listener)
  addEventListener('storage', listener)
  return () => {
    listeners.delete(listener)
    removeEventListener('storage', listener)
  }
}

/** One value in the browser's storage, read again only when its text changes. */
function stored<Value>(name: string, parse: (text: string | null) => Value) {
  let text: string | null = null
  let value = parse(null)
  return {
    read(): Value {
      try {
        const now = localStorage.getItem(name)
        if (now !== text) {
          text = now
          value = parse(now)
        }
      } catch {
        // Blocked. The value of this page is enough.
      }
      return value
    },
    write(next: Value) {
      value = next
      try {
        text = JSON.stringify(next)
        localStorage.setItem(name, text)
      } catch {
        text = null
      }
      listeners.forEach((listener) => listener())
    },
  }
}

const places = stored('places', parsePlaces)
const look = stored('look', parseLook)

export const readPlace = (id: number): Place | undefined => places.read()[id]

export function savePlace(id: number, place: Place): void {
  const kept = Object.entries<Place>({ ...places.read(), [id]: place })
    .sort(([, a], [, b]) => b.at - a.at)
    .slice(0, MOST_BOOKS)
  places.write(Object.fromEntries(kept))
}

export const changeLook = (change: Partial<Look>) =>
  look.write({ ...look.read(), ...change })

export const usePlaces = () =>
  useSyncExternalStore(subscribe, places.read, () => NOWHERE)
export const useLook = () =>
  useSyncExternalStore(subscribe, look.read, () => FIRST_LOOK)
