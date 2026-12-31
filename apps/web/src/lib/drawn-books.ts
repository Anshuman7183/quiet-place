import { describeCover, type Cover } from '@quiet-place/shared'
import type { NextRequest } from 'next/server'
import { z } from 'zod'
import { coverOf, type ListedBook } from '@/components/book-card'

/** A book with its cover already drawn, for lists that are made in the browser. */
export type DrawnBook = ListedBook & { cover: Cover; note?: string }

export const drawn = (book: ListedBook, note?: string): DrawnBook => ({
  ...book,
  cover: describeCover(coverOf(book)),
  note,
})

const question = z.object({
  ids: z.array(z.int().positive().max(2_147_483_647)).min(1).max(100),
})

/**
 * Answers a question about the books on somebody's shelf. The ids come in the body and
 * not in the address, so they are in no log, and nobody keeps the answer.
 */
export async function answerShelf(
  request: NextRequest,
  find: (ids: number[]) => Promise<DrawnBook[]>,
): Promise<Response> {
  const headers = { 'Cache-Control': 'no-store' }
  const asked = question.safeParse(await request.json().catch(() => null))
  if (!asked.success) return Response.json([], { status: 400, headers })
  try {
    return Response.json(await find(asked.data.ids), { headers })
  } catch {
    return Response.json([], { status: 503, headers })
  }
}
