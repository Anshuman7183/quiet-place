import { chooseLook } from './cover'
import { styleOf, wellKnownLook, type Colours } from './drawings'
import { fontFor, type CoverFont } from './fonts'
import { randomFrom } from './random'
import { fitTitle, shortTitle, type FittedText } from './title'

/** The back of a book that stands on a shelf, as plain data. */
export type Spine = {
  colours: Colours // the same as on its cover
  font: CoverFont
  title: FittedText // in hundredths of the height of the shelf
  height: number // the same
  thickness: number // in pixels, because a finger must be able to hit it
}

const THIN = 44
const THICK = 54
const LONG_TITLE = 23 // letters. From here on a title gets two lines
const ENDS = 25 // the bands and the dot, in hundredths of the shelf

/** The same book always gets the same spine. */
export function describeSpine(book: {
  id: number
  title: string
  genre: string | null
}): Spine {
  const style = wellKnownLook(book.id) ?? styleOf(book.genre)
  const random = randomFrom(book.id * 31)
  const wording = shortTitle(book.title)
  const font = fontFor(wording, style.font)
  const isCapitals = style.capitals === true && font === style.font
  const rows = wording.length > LONG_TITLE ? 2 : 1

  const height = Math.round(82 + random() * 18)
  const thickness = Math.round((rows === 2 ? THICK : THIN) + random() * 10)
  return {
    colours: chooseLook(book).colours,
    font,
    title: fitTitle(
      isCapitals ? wording.toUpperCase() : wording,
      font,
      rows === 2 ? 5.6 : 7,
      // The title lies on its side, so its lines are as long as the book is high.
      { width: height - ENDS, height: rows === 2 ? 13.5 : 10 },
      4.4,
    ),
    height,
    thickness,
  }
}
