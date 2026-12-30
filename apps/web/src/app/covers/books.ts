import type { CoverBook } from '@quiet-place/shared'
import { z } from 'zod'
import { parseSearch, searchCatalogue } from '@/lib/catalogue'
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

/** By id, for the lists in chosen-ids.ts. Null without a database. */
export async function readChosen(
  ids: number[],
): Promise<Map<number, PreviewBook> | null> {
  const rows = await readDatabase('books', {
    select: 'id,title,language,primary_genre,book_people(role,people(name))',
    id: `in.(${[...new Set(ids)].join(',')})`,
  })
  if (rows === null) return null
  return new Map(
    rowsSchema.parse(rows).map((row) => [
      row.id,
      {
        id: row.id,
        title: row.title,
        language: row.language,
        genre: row.primary_genre,
        // The first by name, as in the search. A book must keep its cover.
        author:
          row.book_people
            .filter(({ role }) => role === 'author')
            .map(({ people }) => people.name)
            .sort()[0] ?? null,
      },
    ]),
  )
}

/** The 60 most read books that have this as their main genre. */
export async function readGenre(genre: string): Promise<PreviewBook[]> {
  const pages = await Promise.all(
    ['1', '2', '3', '4'].map((page) =>
      searchCatalogue(parseSearch({ genre, sort: 'most-read', page })),
    ),
  )
  return pages
    .flatMap((answer) => answer?.books ?? [])
    .filter((book) => book.primary_genre === genre)
    .slice(0, 60)
    .map((book) => ({
      id: book.id,
      title: book.title,
      language: book.language,
      genre: book.primary_genre,
      author: book.authors[0] ?? null,
    }))
}
