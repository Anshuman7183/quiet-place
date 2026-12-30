import { KNOWLEDGE } from './knowledge'
import { LIFE } from './life'
import { STORIES } from './stories'
import type { Style } from './style'
import { WELL_KNOWN } from './well-known'

export type { Colours, Drawing, Style } from './style'

/** The look of the covers for each genre, by the genre's id. */
export const STYLES: Readonly<Record<string, Style>> = {
  ...STORIES,
  ...KNOWLEDGE,
  ...LIFE,
}

export const styleOf = (genre: string | null): Style =>
  STYLES[genre ?? ''] ?? LIFE.other

const BY_ID = new Map(
  WELL_KNOWN.flatMap(({ ids, look }) => ids.map((id) => [id, look] as const)),
)

/** The own look of a very well-known book, in all its editions. */
export const wellKnownLook = (id: number): Style | undefined => BY_ID.get(id)
