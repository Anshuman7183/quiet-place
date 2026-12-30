import type { BookPage } from '@quiet-place/shared'
import { cacheLife } from 'next/cache'
import { z } from 'zod'
import type { ListedBook } from '@/components/book-card'
import { LISTED, listedSchema, personSchema } from './books'
import { readBook, readGenres } from './catalogue'
import { readSimilar, type SimilarBook } from './similar'
import { readDatabase } from './supabase'
import { livedAtTheSameTime } from './time'
import { readWriters, type Writer } from './writers'

type Person = z.infer<typeof personSchema> & { role: string }

export type WholeBook = BookPage & {
  authors: string[] // as in every list, so that the cover is the same
  persons: Person[]
  genreNames: [id: string, name: string][]
  byTheAuthor: ListedBook[]
  similar: SimilarBook[]
  sameTime: Writer[]
}

const MOST = 12

const personsSchema = z.array(
  z.object({ role: z.string(), people: personSchema }),
)
const worksSchema = z.array(
  z.object({
    books: listedSchema.and(
      z.object({ book_filters: z.object({ popularity: z.int() }) }),
    ),
  }),
)

/**
 * Everything on the page of one book. It is asked once a week, like the
 * catalogue itself. Null if there is no such book.
 */
export async function readWholeBook(id: string): Promise<WholeBook | null> {
  'use cache'
  const book = await readBook(id)
  if (!book) {
    cacheLife('hours') // it can come next Monday
    return null
  }
  cacheLife('weeks')

  const [rows, genres, writers] = await Promise.all([
    readDatabase('book_people', {
      select: 'role,people(id,name,birth_year,death_year,years_are_guess)',
      book_id: `eq.${book.id}`,
    }),
    readGenres(),
    readWriters(),
  ])
  const persons = personsSchema
    .parse(rows ?? [])
    .map(({ role, people }) => ({ role, ...people }))
    .sort((a, b) => (a.name < b.name ? -1 : 1))
  const withRole = (role: string) =>
    persons.filter((person) => person.role === role)
  const author = withRole('author')[0]
  const names = withRole('author').map(({ name }) => name)
  const authors =
    names.length > 0
      ? names
      : withRole('editor').map(({ name }) => `${name} (editor)`)

  const nameOf = new Map(genres.map((genre) => [genre.id, genre.name]))
  const listed: ListedBook = { ...book, authors }
  const [byTheAuthor, similar] = await Promise.all([
    author ? readWorks(author.id, book.id) : [],
    readSimilar({
      ...listed,
      genreName: nameOf.get(book.primary_genre ?? '') ?? '',
      writerYear: author ? yearOf(author) : null,
    }),
  ])
  return {
    ...book,
    authors,
    persons,
    genreNames: book.genres.map((genre) => [genre, nameOf.get(genre) ?? genre]),
    byTheAuthor,
    similar,
    sameTime: contemporaries(author, writers),
  }
}

/** The most read books by somebody, without this one. */
async function readWorks(person: number, without: number) {
  const rows = await readDatabase('book_people', {
    select: `books!inner(${LISTED},book_filters!inner(popularity))`,
    person_id: `eq.${person}`,
    role: 'eq.author',
    'books.book_filters.is_adult': 'is.false',
  })
  const books = worksSchema
    .parse(rows ?? [])
    .map((row) => row.books)
    .filter(({ id }) => id !== without)
    .sort((a, b) => b.book_filters.popularity - a.book_filters.popularity)
  return books.slice(0, MOST)
}

/** The same rule as in the pipeline: at 40, or at the end of a shorter life. */
function yearOf({ birth_year, death_year }: Person): number | null {
  if (birth_year === null) return death_year
  return Math.min(birth_year + 40, death_year ?? Infinity)
}

function contemporaries(author: Person | undefined, writers: Writer[]) {
  if (!author || author.birth_year === null || author.death_year === null)
    return []
  return livedAtTheSameTime(
    { birth: author.birth_year, death: author.death_year },
    writers.filter(({ id }) => id !== author.id),
    3,
  )
}
