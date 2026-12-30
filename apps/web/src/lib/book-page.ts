import {
  listedBooksSchema,
  openBookSchema,
  type OpenBook,
} from '@quiet-place/shared'
import { cacheLife } from 'next/cache'
import type { ListedBook } from '@/components/book-card'
import { languageName } from './names'
import { readDatabase } from './supabase'
import { pick, timeOf, type SimilarBook } from './similar'
import { livedAtTheSameTime } from './time'
import { readWriters, type Writer } from './writers'

/**
 * The page of a book comes in pieces. The book itself is first. The rows below it
 * and the writers of the same time each have an answer of their own, so a slow or
 * failed one never holds the book back.
 */
export type WholeBook = OpenBook & {
  authors: string[] // as in every list, so that the cover is the same
}

const ANY_TIME = -1

/** One piece of the page. "null" means that the database did not answer. */
type Piece<Items> = Items[] | null

/** Null if there is no such book. An error is never kept. */
export async function readWholeBook(id: string): Promise<WholeBook | null> {
  'use cache'
  // The largest number that fits in the id column.
  const isId = /^[1-9]\d{0,9}$/.test(id) && Number(id) <= 2_147_483_647
  const ask = () => readDatabase('rpc/open_book', { wanted: id })
  // Without this answer there is no page, so it is worth a second try.
  const answer = isId ? await ask().catch(ask) : null
  if (answer === null) {
    cacheLife('hours') // it can come next Monday
    return null
  }
  cacheLife('weeks')
  const book = openBookSchema.parse(answer)
  const names = (role: string) =>
    book.persons
      .filter((person) => person.role === role)
      .map(({ name }) => name)
      .sort()
  const authors = names('author')
  return {
    ...book,
    authors:
      authors.length > 0
        ? authors
        : names('editor').map((name) => `${name} (editor)`),
  }
}

export const authorOf = (book: OpenBook) =>
  book.persons
    .filter(({ role }) => role === 'author')
    .sort((a, b) => (a.name < b.name ? -1 : 1))[0]

/** The most read books by somebody, without this one. */
export async function readMoreBy(
  person: number,
  without: number,
): Promise<Piece<ListedBook>> {
  'use cache'
  return keep(() =>
    readList('rpc/more_by', {
      person: String(person),
      without: String(without),
    }),
  )
}

/** Books like this one, with the reason in a few words. */
export async function readSimilar(
  book: WholeBook,
): Promise<Piece<SimilarBook>> {
  const { primary_genre: genre, language } = book
  if (!genre) return []
  const author = authorOf(book)
  const time = author ? timeOf(yearOf(author)) : null
  const [sameTime, sameKind] = await Promise.all([
    time ? readKind(genre, language, time.number) : [],
    readKind(genre, language, ANY_TIME),
  ])
  if (!sameTime || !sameKind) return null
  const genreName = book.genre_names[genre] ?? ''
  const kind =
    language === 'en' ? genreName : `${genreName} in ${languageName(language)}`
  return pick(book, [
    ...sameTime.map((other) => ({
      book: other,
      reason: `Also ${kind}, by a writer of the ${time?.name}`,
    })),
    ...sameKind.map((other) => ({ book: other, reason: `Also ${kind}` })),
  ])
}

/** One answer for all books of the same genre, language and time. */
async function readKind(
  genre: string,
  language: string,
  lived: number,
): Promise<Piece<ListedBook>> {
  'use cache'
  return keep(() =>
    readList('rpc/most_read_of_kind', {
      genre,
      language,
      lived: String(lived),
    }),
  )
}

/** Three well-known writers who lived in these years, without this one. */
export async function readContemporaries(
  person: number,
  birth: number,
  death: number,
): Promise<Piece<Writer>> {
  'use cache'
  return keep(async () =>
    livedAtTheSameTime(
      { birth, death },
      (await readWriters()).filter(({ id }) => id !== person),
      3,
    ),
  )
}

/**
 * Keeps a good answer for weeks and a failed one for a moment. Such a short time
 * also tells Next.js to leave this piece out of the page that it keeps, so the
 * next visitor asks again.
 */
async function keep<Items>(ask: () => Promise<Items[]>): Promise<Piece<Items>> {
  try {
    const items = await ask()
    cacheLife('weeks')
    return items
  } catch {
    cacheLife('seconds')
    return null
  }
}

const readList = async (path: string, params: Record<string, string>) =>
  listedBooksSchema.parse((await readDatabase(path, params)) ?? [])

/** The same rule as in the pipeline: at 40, or at the end of a shorter life. */
function yearOf(person: {
  birth_year: number | null
  death_year: number | null
}): number | null {
  const { birth_year, death_year } = person
  if (birth_year === null) return death_year
  return Math.min(birth_year + 40, death_year ?? Infinity)
}
