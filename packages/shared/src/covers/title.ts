import { lineHeightOf, widthOf, type CoverFont } from './fonts'

/** Lines of text with their size, in hundredths of the width of the cover. */
export type FittedText = { lines: string[]; size: number; lineHeight: number }

type Room = { width: number; height: number }

const SMALLEST = 7
const LARGEST_BROKEN = 9.5
const STEP = 0.25

/**
 * The part of a title that goes on the cover: everything before the first ";"
 * or ":". One letter is not a title, so "W: Dampier en L: Reystogten" gives
 * "W: Dampier en L".
 */
export function shortTitle(title: string): string {
  const whole = title.normalize('NFC').replaceAll('\u00ad', '').trim()
  const start = /^(.{2,}?)\s*[;:](?:\s|$)/u.exec(whole)?.[1] ?? whole
  // "Dictionary (part 1: A to D)" should not become "Dictionary (part 1".
  const closed = start.replace(/\s*[([][^)\]]*$/u, '') || start
  return closed.replace(/[\s,;:/]+$/u, '') || whole
}

/** The largest size, up to the wanted one, at which the title fits its room. */
export function fitTitle(
  title: string,
  font: CoverFont,
  wanted: number,
  room: Room,
  smallest = SMALLEST,
): FittedText {
  const lineHeight = lineHeightOf(font)
  const rows = (size: number) => Math.floor(room.height / (size * lineHeight))
  const parts = partsOf(title)

  for (let size = wanted; size >= smallest; size -= STEP) {
    const lines = wrap(parts, room.width / size, font)
    if (lines && lines.length <= rows(size))
      return { lines: balance(parts, lines, font), size, lineHeight }
  }
  // Now words longer than a line may be broken, with a hyphen.
  let size = Math.min(wanted, LARGEST_BROKEN)
  for (; ; size = Math.max(size - STEP, smallest)) {
    const limit = room.width / size
    const broken = parts.flatMap((part) => breakWord(part, limit, font))
    const lines = wrap(broken, limit, font) ?? broken
    if (lines.length <= rows(size)) return { lines, size, lineHeight }
    if (size === smallest)
      return { lines: clamp(lines, rows(size), limit, font), size, lineHeight }
  }
}

/** One size, and at most this many lines. */
export function fitAuthor(
  author: string,
  size: number,
  width: number,
  rows: number,
): FittedText {
  const font = 'instrument'
  const limit = width / size
  const parts = partsOf(author.normalize('NFC')).flatMap((part) =>
    breakWord(part, limit, font),
  )
  const lines = wrap(parts, limit, font) ?? parts
  return { lines: clamp(lines, rows, limit, font), size, lineHeight: 1.2 }
}

// A line may end after a space or a hyphen, and after any Chinese character.
const CHINESE = String.raw`\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}`
const PART = new RegExp(
  String.raw`(?:[${CHINESE}][、。，」』）！？…]*|[^\s${CHINESE}–—_/-]+[–—_/-]*|[–—_/-]+)\s*`,
  'gu',
)
const partsOf = (text: string): string[] => text.match(PART) ?? [text]

/** Fills one line after the other. Null if a part is longer than a line. */
function wrap(
  parts: string[],
  limit: number,
  font: CoverFont,
): string[] | null {
  const lines: string[] = []
  let line = ''
  for (const part of parts) {
    if (widthOf(part.trimEnd(), font) > limit) return null
    if (line && widthOf((line + part).trimEnd(), font) > limit) {
      lines.push(line.trimEnd())
      line = part
    } else line += part
  }
  return [...lines, line.trimEnd()]
}

/** The same number of lines, but about equally long. */
function balance(parts: string[], lines: string[], font: CoverFont): string[] {
  let best = lines
  let longest = Math.max(...lines.map((line) => widthOf(line, font)))
  for (;;) {
    const next = wrap(parts, longest - 0.05, font)
    if (!next || next.length > lines.length) return best
    best = next
    longest = Math.max(...next.map((line) => widthOf(line, font)))
  }
}

/** Cuts a word that is longer than a line: "Taittiriiya-", "kavallii". */
function breakWord(word: string, limit: number, font: CoverFont): string[] {
  if (widthOf(word.trimEnd(), font) <= limit) return [word]
  const pieces: string[] = []
  let piece = ''
  // A letter stays together with its accents and vowel signs.
  for (const letter of word.match(/\P{M}\p{M}*/gu) ?? [word]) {
    if (piece && widthOf(`${piece}${letter.trimEnd()}-`, font) > limit) {
      const splits = font !== 'thai' && /[\p{L}\p{M}]$/u.test(piece)
      pieces.push(splits ? `${piece}-` : piece)
      piece = letter
    } else piece += letter
  }
  return [...pieces, piece]
}

/** Drops the lines that have no room and ends with "…". */
function clamp(
  lines: string[],
  rows: number,
  limit: number,
  font: CoverFont,
): string[] {
  if (lines.length <= rows) return lines
  const kept = lines.slice(0, Math.max(rows, 1))
  let last = kept.pop() ?? ''
  while (last.includes(' ') && widthOf(`${last}…`, font) > limit)
    last = last.slice(0, last.lastIndexOf(' '))
  while (widthOf(`${last}…`, font) > limit) last = last.slice(0, -1)
  return [...kept, `${last.replace(/[\s,;:.-]+$/u, '')}…`]
}
