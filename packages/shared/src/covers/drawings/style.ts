import type { LatinFont } from '../fonts'
import type { Shape } from '../shapes'

/** Background, text, and the two colours of the drawing. */
export type Colours = readonly [
  back: string,
  ink: string,
  main: string,
  second: string,
]

export type Drawing = {
  /**
   * The highest point that the drawing reaches while it moves. The title stays
   * above it. Curtains and thin frames don't count, because they lie behind it.
   */
  top: number
  draw: (colours: Colours, random: () => number, title: string) => Shape[]
}

/** How the covers of one genre look. */
export type Style = {
  font: LatinFont
  size: number // of the title, in hundredths of the width of the cover
  capitals?: true
  centred?: true
  colours: readonly Colours[]
  drawings: readonly Drawing[]
  /**
   * Added to the id of each book before the choice. Any number works. This one
   * was tried out, so that the most read books of the genre look different.
   */
  shuffle?: number
}
