import { describe, expect, it } from 'vitest'
import { chooseLook, describeCover } from './cover'
import { COVER_TEXT } from './cover-text'
import { STYLES, type Colours, type Drawing } from './drawings'
import { widthOf } from './fonts'
import mostRead from './most-read.json'
import hardTitles from './hard-titles.json'
import { shortTitle } from './title'

// Real books: the 50 longest titles, the longest words, one-letter titles, and
// one title in each of the 140 languages of the catalogue.
const covers = hardTitles.map((book) => ({ book, cover: describeCover(book) }))
const genres = Object.entries(STYLES)
// Drawings and sets of colours for the 10 biggest genres. All others have at
// least 2 and 4.
const WANTED: Record<string, [drawings: number, colours: number]> = {
  'novels-and-stories': [12, 6],
  biography: [5, 6],
  history: [5, 6],
  travel: [5, 6],
  religion: [5, 6],
  poetry: [5, 6],
  children: [5, 6],
  drama: [5, 6],
  'essays-and-magazines': [5, 6],
  'science-and-nature': [5, 6],
}
const titled = (title: string, genre = 'history') =>
  describeCover({ id: 7, title, author: 'Jane Austen', genre })

describe('the look of a genre', () => {
  it('exists for all 36 genres and for books without one', () => {
    expect(genres).toHaveLength(37)
    expect(titled('Emma', 'no-such-genre').shapes.length).toBeGreaterThan(0)
    expect(
      describeCover({ id: 1, title: 'Emma', author: null, genre: null }).author,
    ).toBeNull()
  })

  it.each(genres)('%s has enough variety', (genre, style) => {
    const [drawings, colours] = WANTED[genre] ?? [2, 4]
    expect(style.drawings.length).toBeGreaterThanOrEqual(drawings)
    expect(style.colours.length).toBeGreaterThanOrEqual(colours)
    const backs = new Set(style.colours.map(([back]) => back))
    expect(backs.size).toBe(style.colours.length)
  })

  it.each(genres)('%s has readable text', (_, style) => {
    for (const [back, ink] of style.colours) {
      expect(contrast(back, ink)).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('uses every drawing and every set of colours about equally', () => {
    const genre = 'novels-and-stories'
    const style = STYLES[genre]
    const looks = (style?.drawings.length ?? 0) * (style?.colours.length ?? 0)
    const seen = new Map<Drawing, Map<Colours, number>>()
    for (let id = 1; id <= looks * 100; id++) {
      const { drawing, colours } = chooseLook({ id: 500_000 + id, genre })
      const times = seen.get(drawing) ?? new Map<Colours, number>()
      seen.set(drawing, times.set(colours, (times.get(colours) ?? 0) + 1))
    }
    const times = [...seen.values()].flatMap((colours) => [...colours.values()])
    expect(times).toHaveLength(looks)
    expect(Math.min(...times)).toBeGreaterThan(60)
  })
})

// The 60 most read books of the biggest genres, by main genre, in December 2026.
describe('the most read books', () => {
  it.each(Object.entries(mostRead))(
    'of %s rarely look the same',
    (genre, ids) => {
      const seen = new Map<Drawing, Map<Colours, number>>()
      for (const id of ids) {
        const { drawing, colours } = chooseLook({ id, genre })
        const times = seen.get(drawing) ?? new Map<Colours, number>()
        seen.set(drawing, times.set(colours, (times.get(colours) ?? 0) + 1))
      }
      const times = [...seen.values()].flatMap((colours) => [
        ...colours.values(),
      ])
      expect(Math.max(...times)).toBeLessThanOrEqual(3)
    },
  )
})

describe('describeCover', () => {
  it('always gives a book the same cover', () => {
    for (const { book, cover } of covers.slice(0, 40)) {
      expect(describeCover({ ...book })).toEqual(cover)
    }
  })

  it('is plain data, so the mobile app can use it too', () => {
    for (const { cover } of covers) {
      expect(JSON.parse(JSON.stringify(cover))).toEqual(cover)
      expect(JSON.stringify(cover.shapes)).not.toMatch(/NaN|Infinity|undefined/)
    }
  })

  it('keeps every line inside the cover', () => {
    for (const { cover } of covers) {
      for (const line of cover.title.lines) {
        const width = widthOf(line, cover.font) * cover.title.size
        expect(width, line).toBeLessThanOrEqual(COVER_TEXT.width + 0.01)
      }
    }
  })

  it('keeps the text above the drawing', () => {
    for (const { book, cover } of covers) {
      const { title, author, drawingTop } = cover
      const end =
        COVER_TEXT.top +
        title.lines.length * title.size * title.lineHeight +
        (author
          ? COVER_TEXT.authorGap +
            author.lines.length * author.size * author.lineHeight
          : 0)
      expect(end, book.title).toBeLessThan(drawingTop / 2)
      expect(title.size, book.title).toBeGreaterThanOrEqual(7)
    }
  })

  it('shows the whole title, or ends with "…"', () => {
    const letters = (text: string) => text.replace(/[\s-]/g, '').toLowerCase()
    for (const { book, cover } of covers) {
      const shown = letters(cover.title.lines.join(''))
      const whole = letters(shortTitle(book.title))
      if (shown.endsWith('…')) {
        expect(whole.startsWith(shown.slice(0, -1)), book.title).toBe(true)
      } else expect(shown).toBe(whole)
    }
  })

  it.each([
    ['Z', ['Z']],
    ['羹', ['羹']],
    ['K', ['K']],
  ])('shows the one-letter title %s', (title, lines) => {
    expect(titled(title).title.lines).toEqual(lines)
  })

  it('breaks a word only if it is longer than a line', () => {
    const broken = titled('Donaudampfschifffahrtselektrizitätenhaupt').title
    expect(broken.lines.length).toBeGreaterThan(1)
    expect(broken.lines[0]).toMatch(/\p{L}-$/u)
    expect(titled('Responsibilities').title.lines).toEqual(['Responsibilities'])
  })

  it.each([
    ['紅樓夢', 'chinese'],
    ['திருக்குறள்', 'tamil'],
    ['ఆంధ్ర', 'telugu'],
    ['ಕನ್ನಡ', 'kannada'],
    ['ഇന്ദുലേഖ', 'malayalam'],
    ['गोदान', 'devanagari'],
    ['ديوان', 'arabic'],
    ['ספר', 'hebrew'],
    ['ไทย', 'thai'],
    ['Οδύσσεια', 'notoSerif'],
    ['Война и мир', 'notoSerif'],
    ['Kṛṣṇa', 'notoSerif'],
  ])('writes %s in a font that has its letters', (title, font) => {
    expect(titled(title).font).toBe(font)
  })
})

describe('shortTitle', () => {
  it.each([
    ['Frankenstein; Or, The Modern Prometheus', 'Frankenstein'],
    ['Moby Dick: or, The Whale', 'Moby Dick'],
    ['Emma', 'Emma'],
    ['The 9:15 train', 'The 9:15 train'],
    ['W: Dampier en L: Reystogten', 'W: Dampier en L'],
    ['Dictionary (part 1: A to D)', 'Dictionary'],
    ['Poems,', 'Poems'],
    [':', ':'],
  ])('%s', (title, short) => {
    expect(shortTitle(title)).toBe(short)
  })
})

/** The contrast of two colours, as WCAG 2.2 defines it. */
function contrast(one: string, other: string): number {
  const light = (colour: string) => {
    const [red = 0, green = 0, blue = 0] = [1, 3, 5].map((start) => {
      const value = parseInt(colour.slice(start, start + 2), 16) / 255
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue
  }
  const [dark = 0, bright = 0] = [light(one), light(other)].sort(
    (a, b) => a - b,
  )
  return (bright + 0.05) / (dark + 0.05)
}
