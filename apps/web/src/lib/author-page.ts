import { cacheLife } from 'next/cache'
import { z } from 'zod'
import type { ListedBook } from '@/components/book-card'
import { LISTED, listedSchema, personSchema } from './books'
import { readSummaries, type Summary } from './catalogue'
import { readDatabase } from './supabase'
import { livedAtTheSameTime } from './time'
import { readWriters, type Writer } from './writers'

export type Work = ListedBook & { role: string; print_year: number | null }

export type AuthorPage = z.infer<typeof personSchema> & {
  works: Work[] // the most read first, without books for adults
  forAdults: number
  onShelf: Work[]
  summaries: Map<number, Summary>
  sameTime: Writer[]
  namesakes: { id: number; name: string }[]
}

const ON_THE_SHELF = 40

const worksSchema = z.array(
  z.object({
    role: z.string(),
    books: listedSchema.and(
      z.object({
        print_year: z.int().nullable(),
        book_filters: z.object({ popularity: z.int(), is_adult: z.boolean() }),
      }),
    ),
  }),
)

/** Somebody who wrote, edited or translated books. Null if there is nobody. */
export async function readAuthor(id: string): Promise<AuthorPage | null> {
  'use cache'
  // The largest number that fits in the id column.
  const isId = /^[1-9]\d{0,9}$/.test(id) && Number(id) <= 2_147_483_647
  const [person] = isId
    ? z.array(personSchema).parse(
        (await readDatabase('people', {
          select: 'id,name,birth_year,death_year,years_are_guess',
          id: `eq.${id}`,
        })) ?? [],
      )
    : []
  if (!person) {
    cacheLife('hours') // somebody can come next Monday
    return null
  }
  cacheLife('weeks')

  const [rows, writers, sameName] = await Promise.all([
    readDatabase('book_people', {
      select: `role,books(${LISTED},print_year,book_filters(popularity,is_adult))`,
      person_id: `eq.${person.id}`,
    }),
    readWriters(),
    readDatabase('people', {
      select: 'id,name',
      name: `eq.${person.name}`,
      id: `neq.${person.id}`,
      limit: '10',
    }),
  ])
  const all = worksSchema
    .parse(rows ?? [])
    .map(({ role, books }) => ({ ...books, role }))
    .sort((a, b) => b.book_filters.popularity - a.book_filters.popularity)
  const works = all.filter(({ book_filters }) => !book_filters.is_adult)
  const onShelf = works
    .filter(({ role }) => role === 'author')
    .filter(isFirst)
    .slice(0, ON_THE_SHELF)
  const { birth_year: birth, death_year: death } = person
  return {
    ...person,
    works,
    forAdults: all.length - works.length,
    onShelf,
    summaries: await readSummaries(onShelf.map(({ id }) => id)),
    sameTime:
      birth !== null && death !== null
        ? livedAtTheSameTime(
            { birth, death },
            writers.filter((writer) => writer.id !== person.id),
            6,
          )
        : [],
    namesakes: z
      .array(personSchema.pick({ id: true, name: true }))
      .parse(sameName ?? []),
  }
}

const isFirst = (book: Work, index: number, all: Work[]) =>
  all.findIndex(({ id }) => id === book.id) === index
