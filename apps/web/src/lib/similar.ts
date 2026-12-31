import type { ListedBook } from '@/components/book-card'
import { LIVED } from './browse'
import { mainTitle, sameness } from './titles'

export type SimilarBook = { book: ListedBook; reason: string }

const MOST = 12
const MOST_BY_ONE_WRITER = 2

/**
 * Books like this one, without the book itself, other editions of it, and books by
 * its writers. This is a simple start, and Stage 7 brings a better one.
 */
export function pick(book: ListedBook, found: SimilarBook[]): SimilarBook[] {
  const seen = new Set([sameness(book.title)])
  const byWriter = new Map<string, number>()
  return found
    .filter(({ book: other }) => {
      const title = sameness(other.title)
      const writer = other.authors[0] ?? ''
      const books = byWriter.get(writer) ?? 0
      if (seen.has(title) || (writer && books >= MOST_BY_ONE_WRITER))
        return false
      if (other.authors.some((name) => book.authors.includes(name)))
        return false
      seen.add(title)
      byWriter.set(writer, books + 1)
      return true
    })
    .slice(0, MOST)
}

/**
 * One list from the lists for several saved books: one of these, one of those, and so
 * on. No book comes twice, and none that is saved already.
 */
export function mixSimilar(
  lists: { book: ListedBook; similar: SimilarBook[] }[],
  saved: number[],
): SimilarBook[] {
  const seen = new Set(lists.map(({ book }) => sameness(book.title)))
  const longest = Math.max(0, ...lists.map(({ similar }) => similar.length))
  return Array.from({ length: longest }, (_, place) =>
    lists.flatMap(({ book, similar }) => {
      const found = similar[place]
      return found
        ? [{ book: found.book, reason: `Like ${mainTitle(book.title)}` }]
        : []
    }),
  )
    .flat()
    .filter(({ book }) => {
      const title = sameness(book.title)
      if (seen.has(title) || saved.includes(book.id)) return false
      seen.add(title)
      return true
    })
    .slice(0, MOST)
}

/** The time of a writer: its name, and its number in the database. */
export function timeOf(
  year: number | null,
): { name: string; number: number } | null {
  if (year === null) return null
  const number = [500, 1500, 1700, 1800, 1900].filter(
    (end) => year >= end,
  ).length
  return { name: Object.values(LIVED)[number] ?? '', number }
}
