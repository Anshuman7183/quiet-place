import { KNOWLEDGE } from './knowledge'
import { LIFE } from './life'
import { STORIES } from './stories'
import type { Style } from './style'

export type { Colours, Drawing, Style } from './style'

/** The look of the covers for each genre, by the genre's id. */
export const STYLES: Readonly<Record<string, Style>> = {
  ...STORIES,
  ...KNOWLEDGE,
  ...LIFE,
}

export const styleOf = (genre: string | null): Style =>
  STYLES[genre ?? ''] ?? LIFE.other
