import type { NextRequest } from 'next/server'
import { readSimilar, readWholeBook } from '@/lib/book-page'
import { answerShelf, drawn } from '@/lib/drawn-books'
import { mixSimilar } from '@/lib/similar'

const LOOKED_AT = 6 // enough for a row, and quick

/** Books like the last ones that somebody saved. */
export const POST = (request: NextRequest) =>
  answerShelf(request, async (ids) => {
    const books = await Promise.all(
      ids.slice(0, LOOKED_AT * 2).map((id) => readWholeBook(String(id))),
    )
    const saved = books
      .filter((book) => book !== null)
      .filter((book) => !book.is_adult)
      .slice(0, LOOKED_AT)
    const lists = await Promise.all(
      saved.map(async (book) => ({
        book,
        similar: (await readSimilar(book)) ?? [],
      })),
    )
    return mixSimilar(lists, ids).map(({ book, reason }) => drawn(book, reason))
  })
