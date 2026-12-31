/**
 * The clean format of a book: parts with numbered blocks of plain text. Nothing in it
 * is HTML, so nothing from outside can run or change our page.
 */

/** Plain text, or text with marks: i, b, s (small capitals), u (up), d (down). */
export type Run = string | [text: string, marks: string, target?: string]

export type Block = {
  kind:
    | 'text'
    | 'heading'
    | 'verse' // its line breaks and spaces count
    | 'quote'
    | 'item'
    | 'note' // a footnote
    | 'caption' // of a picture that we leave out
    | 'row' // of a table
    | 'break'
  runs?: Run[]
  cells?: Run[][] // only in a row
  level?: number // only in a heading, 1 to 4
  align?: 'center' | 'end'
  ids?: string[] // what a link inside the book can lead to
}

/** What the reader shows at once: a chapter, or a few short ones. */
export type Part = {
  first: number // the number of its first block, counted through the whole book
  blocks: Block[]
}

/** The last line. Without it, the book is not complete. */
export type End = { parts: number; blocks: number }

export const plainText = (runs: Run[] = []) =>
  runs.map((run) => (typeof run === 'string' ? run : run[0])).join('')
