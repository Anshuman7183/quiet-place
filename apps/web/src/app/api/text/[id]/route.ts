import type { NextRequest } from 'next/server'
import { fetchBook, isOpenBook } from '@/lib/book-text/fetch-book'
import { limitPerMinute } from '@/lib/limit'

export const maxDuration = 120

const mayOpen = limitPerMinute(10)
const ROBOTS = /bot|crawl|spider|slurp/i
const MONTH = 60 * 60 * 24 * 30

const refuse = (status: number) =>
  new Response(null, { status, headers: { 'Cache-Control': 'no-store' } })

/**
 * The text of one book, only after somebody pressed "Read" on our own page. Vercel
 * keeps the answer for a month, so most readers never reach this function.
 */
export async function GET(
  request: NextRequest,
  { params }: RouteContext<'/api/text/[id]'>,
): Promise<Response> {
  const { id } = await params
  if (!/^[1-9]\d{0,9}$/.test(id)) return refuse(404)
  // Every browser says itself where a question comes from.
  if (
    request.headers.get('sec-fetch-site') !== 'same-origin' ||
    ROBOTS.test(request.headers.get('user-agent') ?? '')
  )
    return refuse(403)
  // Vercel writes this header itself, so a visitor can't invent one.
  const visitor = request.headers.get('x-forwarded-for') ?? ''
  if (!mayOpen(visitor, id)) return refuse(429)
  try {
    const text = (await isOpenBook(Number(id)))
      ? await fetchBook(Number(id))
      : null
    if (!text) return refuse(404)
    return new Response(text, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'public, max-age=86400',
        'Vercel-CDN-Cache-Control': `max-age=${MONTH}`,
      },
    })
  } catch (error) {
    console.error(`The text of book ${id} did not come:`, String(error))
    return refuse(502)
  }
}
