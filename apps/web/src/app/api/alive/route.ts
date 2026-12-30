import type { NextRequest } from 'next/server'
import { parseYear, readAlive } from '@/lib/alive'

const LAST_PAGE = 500

/** The writers of a year, for the page "Walk through time". */
export async function GET(request: NextRequest) {
  const asked = request.nextUrl.searchParams
  const page = Math.trunc(Number(asked.get('page')))
  try {
    const answer = await readAlive(
      parseYear(asked.get('year')),
      Math.min(Math.max(page || 1, 1), LAST_PAGE),
    )
    return Response.json(answer, {
      headers: {
        'Cache-Control': 's-maxage=86400, stale-while-revalidate=604800',
      },
    })
  } catch {
    return Response.json(null, { status: 503 })
  }
}
