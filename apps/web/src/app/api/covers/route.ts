import { describeCover, type Cover } from '@quiet-place/shared'
import type { NextRequest } from 'next/server'
import { coverOf } from '@/components/book-card'
import { listBooks } from '@/lib/books'

const MOST = 60 // more than the longest shelf

/** The drawn covers of a few books, for the lower parts of a page. */
export async function GET(request: NextRequest) {
  const text = request.nextUrl.searchParams.get('ids') ?? ''
  const isList = /^[1-9]\d{0,9}(,[1-9]\d{0,9})*$/.test(text)
  const ids = text.split(',').map(Number)
  if (!isList || ids.length > MOST || ids.some((id) => id > 2_147_483_647))
    return Response.json({}, { status: 400 })
  try {
    const books = await listBooks(ids)
    const covers: Record<string, Cover> = Object.fromEntries(
      books.map((book) => [book.id, describeCover(coverOf(book))]),
    )
    return Response.json(covers, {
      // Everybody gets the same covers, so Vercel keeps them.
      headers: {
        'Cache-Control': 's-maxage=86400, stale-while-revalidate=604800',
      },
    })
  } catch {
    return Response.json({}, { status: 503 })
  }
}
