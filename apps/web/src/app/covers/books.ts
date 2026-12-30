import type { CoverBook } from '@quiet-place/shared'
import { z } from 'zod'
import { readDatabase } from '@/lib/supabase'

const rowsSchema = z.array(
  z.object({
    id: z.int(),
    title: z.string(),
    language: z.string(),
    primary_genre: z.string().nullable(),
    book_people: z.array(
      z.object({ role: z.string(), people: z.object({ name: z.string() }) }),
    ),
  }),
)

export type PreviewBook = CoverBook & { language: string }

/** Null if the settings for the database are missing. */
async function readBooks(
  filter: Record<string, string>,
): Promise<PreviewBook[] | null> {
  const rows = await readDatabase('books', {
    select: 'id,title,language,primary_genre,book_people(role,people(name))',
    ...filter,
  })
  if (rows === null) return null
  return rowsSchema.parse(rows).map((row) => ({
    id: row.id,
    title: row.title,
    language: row.language,
    genre: row.primary_genre,
    author:
      row.book_people.find(({ role }) => role === 'author')?.people.name ??
      null,
  }))
}

/** By id, for the lists in chosen-ids.ts. */
export async function readChosen(ids: number[]) {
  const books = await readBooks({ id: `in.(${ids.join(',')})` })
  return books && new Map(books.map((book) => [book.id, book]))
}

/** The first 60 books of a genre. */
export const readGenre = (genre: string) =>
  readBooks({ primary_genre: `eq.${genre}`, order: 'id', limit: '60' })
