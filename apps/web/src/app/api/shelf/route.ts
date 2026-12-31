import type { NextRequest } from 'next/server'
import { listBooks } from '@/lib/books'
import { answerShelf, drawn } from '@/lib/drawn-books'

/** The saved books. One that has left the library is not in the answer. */
export const POST = (request: NextRequest) =>
  answerShelf(request, async (ids) =>
    (await listBooks(ids)).map((book) => drawn(book)),
  )
