import { cacheLife } from 'next/cache'
import { z } from 'zod'
import { readDatabase } from './supabase'
import type { Lifetime } from './time'

export type Writer = Lifetime & {
  about: boolean // the years are not certain
  id: number
  name: string
  book: { id: number; title: string; genre: string | null } // the most read one
}

const WRITERS = 150
// Longer or shorter lives than these are mistakes in the catalogue.
const LIFE = { shortest: 12, longest: 110 }

const rowsSchema = z.array(
  z.object({
    books: z.object({
      id: z.int(),
      title: z.string(),
      primary_genre: z.string().nullable(),
      book_people: z.array(
        z.object({
          role: z.string(),
          people: z.object({
            id: z.int(),
            name: z.string(),
            birth_year: z.int().nullable(),
            death_year: z.int().nullable(),
            years_are_guess: z.boolean(),
          }),
        }),
      ),
    }),
  }),
)

/**
 * The most read writers whose years we know, in the order of their births. They
 * come from the 1,000 most read books, the most that one question may ask for.
 */
export async function readWriters(): Promise<Writer[]> {
  'use cache' // the home page and all book pages share one answer
  cacheLife('days')
  const rows = await readDatabase('book_filters', {
    select:
      'books(id,title,primary_genre,book_people(role,people(id,name,birth_year,death_year,years_are_guess)))',
    is_adult: 'is.false',
    order: 'popularity.desc,book_id',
    limit: '1000',
  })
  const books = rowsSchema.parse(rows ?? []).map((row) => row.books)
  const writers = new Map<number, Writer>()
  for (const { book_people, primary_genre, ...book } of books) {
    for (const { role, people } of book_people) {
      const { id, name, birth_year: birth, death_year: death } = people
      if (role !== 'author' || birth === null || death === null) continue
      const years = death - birth
      if (years < LIFE.shortest || years > LIFE.longest) continue
      if (writers.has(id)) continue
      writers.set(id, {
        id,
        name,
        birth,
        death,
        about: people.years_are_guess,
        book: { ...book, genre: primary_genre },
      })
    }
  }
  return [...writers.values()]
    .slice(0, WRITERS)
    .sort((a, b) => a.birth - b.birth || a.death - b.death)
}
