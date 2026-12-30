import {
  STYLES,
  styleOf,
  wellKnownLook,
  type Colours,
  type Drawing,
} from './drawings'
import { fontFor, type CoverFont } from './fonts'
import { randomFrom } from './random'
import type { Shape } from './shapes'
import { fitAuthor, fitTitle, shortTitle, type FittedText } from './title'

export type CoverBook = {
  id: number
  title: string
  author: string | null
  genre: string | null
}

/**
 * What a cover looks like, as plain data. Sizes of text are in hundredths of the
 * width of the cover, and the shapes are drawn on 200 by 300.
 */
export type Cover = {
  colours: Colours
  font: CoverFont
  isCentred: boolean
  title: FittedText
  author: FittedText | null
  drawingTop: number // the text ends above this line
  shapes: Shape[]
}

/** The room for text on a cover, in the same hundredths. */
export const COVER_TEXT = {
  top: 12.75,
  left: 10,
  width: 82,
  authorSize: 5.8,
  authorGap: 3.6, // between title and author
  gap: 3, // between the text and the drawing
}

export const COVER_GENRES = Object.keys(STYLES)

/** The drawing and the colours of a book, and random numbers for its details. */
export function chooseLook(book: { id: number; genre: string | null }): {
  drawing: Drawing
  colours: Colours
  random: () => number
} {
  const style = wellKnownLook(book.id) ?? styleOf(book.genre)
  const random = randomFrom(book.id + (style.shuffle ?? 0))
  const pick = <Item>(list: readonly Item[]): Item =>
    list[Math.floor(random() * list.length)] as Item
  return {
    drawing: pick(style.drawings),
    colours: pick(style.colours),
    random,
  }
}

/**
 * Draws the cover of a book. The same book always gets the same cover: every
 * choice comes from its id, and nothing is stored.
 */
export function describeCover(book: CoverBook): Cover {
  const style = wellKnownLook(book.id) ?? styleOf(book.genre)
  const { drawing, colours, random } = chooseLook(book)

  const wording = shortTitle(book.title)
  const font = fontFor(wording, style.font)
  const isCapitals = style.capitals === true && font === style.font
  const { top, width, authorSize, authorGap, gap } = COVER_TEXT

  const author = book.author
    ? fitAuthor(book.author, authorSize, width, 2)
    : null
  const authorHeight = author
    ? authorGap + author.lines.length * author.size * author.lineHeight
    : 0
  const title = fitTitle(
    isCapitals ? wording.toUpperCase() : wording,
    font,
    style.size * calmer(wording.length),
    { width, height: drawing.top / 2 - gap - top - authorHeight },
  )
  return {
    colours,
    font,
    isCentred: style.centred === true,
    title,
    author,
    drawingTop: drawing.top,
    shapes: drawing.draw(colours, random, wording),
  }
}

/** Longer titles start smaller, so they don't shout. */
function calmer(letters: number): number {
  if (letters > 44) return 0.63
  if (letters > 28) return 0.79
  return letters > 17 ? 0.9 : 1
}
