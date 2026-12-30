import { describeCover, type Cover } from '@quiet-place/shared'
import type { NextRequest } from 'next/server'
import { coverOf } from '@/components/book-card'
import { forEveryone } from '@/lib/adult-books'
import { parseSearch } from '@/lib/browse'
import { readGenres, searchCatalogue } from '@/lib/catalogue'

export type Suggestion = {
  id: number
  title: string
  writers: string
  genre: string | null
  cover: Cover
}

const MOST = 6

/** Up to 6 books while somebody types. Everybody who types the same gets the
 * same answer, so Vercel keeps it for a day and the database can rest. */
export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get('q') ?? ''
  const search = parseSearch({ q: query })
  if (search.query.length < 2) return Response.json([])
  try {
    const [answer, genres] = await Promise.all([
      searchCatalogue(search),
      readGenres(),
    ])
    const names = new Map(genres.map(({ id, name }) => [id, name]))
    const suggestions: Suggestion[] = forEveryone(answer?.books ?? [])
      .slice(0, MOST)
      .map((book) => ({
        id: book.id,
        title: book.title,
        writers: book.authors.join(', '),
        genre: names.get(book.primary_genre ?? '') ?? null,
        cover: describeCover(coverOf(book)),
      }))
    return Response.json(suggestions, {
      headers: {
        'Cache-Control': 's-maxage=86400, stale-while-revalidate=604800',
      },
    })
  } catch {
    return Response.json([], { status: 503 })
  }
}
