import type { ListedBook } from '@/components/book-card'
import { LIVED, type Search } from './browse'
import { readMostRead } from './catalogue'
import { languageName } from './names'

export type SimilarBook = { book: ListedBook; reason: string }

type Wanted = ListedBook & {
  genreName: string
  writerYear: number | null // the year the writer was 40, or died if younger
}

const MOST = 12
const MOST_BY_ONE_WRITER = 2

/**
 * Books like this one, with the reason in a few words. This is a simple start:
 * the same genre, language and time. Stage 7 replaces only this function.
 */
export async function readSimilar(book: Wanted): Promise<SimilarBook[]> {
  const genre = book.primary_genre
  if (!genre) return []
  const lived = timeOf(book.writerYear)
  const like: Partial<Search> = { genres: [genre], languages: [book.language] }
  const kind =
    book.language === 'en'
      ? book.genreName
      : `${book.genreName} in ${languageName(book.language)}`
  const [sameTime, sameKind] = await Promise.all([
    lived ? readMostRead({ ...like, lived: [lived] }, 2) : [],
    readMostRead(like, 2),
  ])
  return pick(book, [
    ...sameTime.map((other) => ({
      book: other,
      reason: `Also ${kind}, by a writer of the ${lived && LIVED[lived]}`,
    })),
    ...sameKind.map((other) => ({ book: other, reason: `Also ${kind}` })),
  ])
}

/** Without the book itself, other editions of it, and books by its writers. */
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

const sameness = (title: string) =>
  (title.split(/[;:]/)[0] ?? title).toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')

function timeOf(year: number | null): keyof typeof LIVED | null {
  if (year === null) return null
  if (year < 500) return 'before-500'
  if (year < 1500) return '500-1500'
  if (year < 1700) return '1500-1700'
  if (year < 1800) return '1700s'
  return year < 1900 ? '1800s' : '1900s'
}
