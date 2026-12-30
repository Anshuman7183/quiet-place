import { describe, expect, it } from 'vitest'
import { describeCover } from './cover'
import { widthOf } from './fonts'
import hardTitles from './hard-titles.json'
import { describeSpine } from './spine'

describe('describeSpine', () => {
  const spines = hardTitles.map((book) => ({
    book,
    spine: describeSpine(book),
  }))

  it('has the colours of the cover, and is always the same', () => {
    for (const { book, spine } of spines) {
      expect(spine.colours).toEqual(describeCover(book).colours)
      expect(describeSpine({ ...book })).toEqual(spine)
    }
  })

  it('keeps the title inside the book', () => {
    for (const { book, spine } of spines) {
      const { lines, size, lineHeight } = spine.title
      for (const line of lines) {
        const length = widthOf(line, spine.font) * size
        expect(length, line).toBeLessThanOrEqual(spine.height - 24.9)
      }
      expect(lines.length * size * lineHeight, book.title).toBeLessThan(15)
    }
  })

  it('is wide enough for a finger', () => {
    for (const { spine } of spines)
      expect(spine.thickness).toBeGreaterThanOrEqual(44)
  })
})
