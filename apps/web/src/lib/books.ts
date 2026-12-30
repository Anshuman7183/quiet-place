import { listedBooksSchema } from '@quiet-place/shared'
import { z } from 'zod'
import type { ListedBook } from '@/components/book-card'
import { readDatabase } from './supabase'

export const personSchema = z.object({
  id: z.int(),
  name: z.string(),
  birth_year: z.int().nullable(),
  death_year: z.int().nullable(),
  years_are_guess: z.boolean(),
})

/** What the Data API must send for each book in a list. */
export const LISTED =
  'id,title,language,primary_genre,book_people(role,people(name))'

export const listedSchema = z
  .object({
    id: z.int(),
    title: z.string(),
    language: z.string(),
    primary_genre: z.string().nullable(),
    book_people: z.array(
      z.object({ role: z.string(), people: z.object({ name: z.string() }) }),
    ),
  })
  .transform(({ book_people, ...book }): ListedBook => {
    // In ABC order, as in the search. A book must always get the same cover.
    const names = (role: string) =>
      book_people
        .filter((person) => person.role === role)
        .map(({ people }) => people.name)
        .sort()
    const authors = names('author')
    return {
      ...book,
      authors:
        authors.length > 0
          ? authors
          : names('editor').map((name) => `${name} (editor)`),
    }
  })

/** These books, in this order. Ids that we don't have are left out. */
export async function readBooks(ids: number[]): Promise<ListedBook[]> {
  const rows = await readDatabase('books', {
    select: LISTED,
    id: `in.(${ids.join(',')})`,
  })
  const books = new Map(
    z
      .array(listedSchema)
      .parse(rows ?? [])
      .map((book) => [book.id, book]),
  )
  return ids.flatMap((id) => books.get(id) ?? [])
}

/** The same, with the authors exactly as in a search. */
export async function listBooks(ids: number[]): Promise<ListedBook[]> {
  const rows = await readDatabase('rpc/list_books', { ids: `{${ids.join()}}` })
  // "No books" would be wrong if nobody was asked.
  if (rows === null) throw new Error('The database is not connected.')
  return listedBooksSchema.parse(rows)
}
