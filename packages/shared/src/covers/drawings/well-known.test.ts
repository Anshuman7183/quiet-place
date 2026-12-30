import { describe, expect, it } from 'vitest'
import { chooseLook, describeCover } from '../cover'
import { WELL_KNOWN } from './well-known'

const ids = WELL_KNOWN.flatMap((known) => known.ids)
const books = WELL_KNOWN.map((known) => [known.book, known] as const)
const drawingOf = (id: number) => chooseLook({ id, genre: 'history' }).drawing

describe('the well-known books', () => {
  it('are the 24 of the home page, and no edition is there twice', () => {
    expect(WELL_KNOWN).toHaveLength(24)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('each have a drawing that no other book has', () => {
    const drawings = WELL_KNOWN.flatMap(({ look }) => look.drawings)
    expect(new Set(drawings).size).toBe(24)
  })

  it('look the same in every edition, whatever their genre is', () => {
    const whale = WELL_KNOWN.find(({ book }) => book === 'Moby Dick')
    expect(whale?.ids).toHaveLength(3)
    for (const id of whale?.ids ?? []) {
      expect(drawingOf(id)).toBe(whale?.look.drawings[0])
    }
  })

  it.each(books)('%s has readable text', (_, { look }) => {
    for (const [back, ink] of look.colours) {
      expect(contrast(back, ink)).toBeGreaterThanOrEqual(4.5)
    }
  })

  it.each(books)('%s shows all its colours', (_, { ids, look }) => {
    const seen = ids.map((id) => chooseLook({ id, genre: null }).colours)
    expect(new Set(seen).size).toBe(look.colours.length)
    expect(seen[0]).toBe(look.colours[0]) // the edition on the home page
  })

  it('have covers of plain data, and small ones', () => {
    for (const { book, ids } of WELL_KNOWN) {
      for (const id of ids) {
        const cover = describeCover({
          id,
          title: book,
          author: null,
          genre: null,
        })
        const shapes = JSON.stringify(cover.shapes)
        expect(JSON.parse(JSON.stringify(cover))).toEqual(cover)
        expect(shapes).not.toMatch(/NaN|Infinity|undefined/)
        expect(shapes.length, book).toBeLessThan(3000)
      }
    }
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
