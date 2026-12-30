import type { Style } from './style'

export type WellKnown = {
  book: string // only for people who read this file
  ids: readonly number[] // every edition in the catalogue
  look: Style
}

/** Books that have a drawing of their own. */
export const WELL_KNOWN: readonly WellKnown[] = []
