import type { NextRequest } from 'next/server'
import type { z } from 'zod'
import type { GoogleAnswer } from './google-books'

/** What both questions about shops have in common. Nobody keeps an answer. */
export async function answerForShops<Question>(
  request: NextRequest,
  schema: z.ZodType<Question>,
  find: (question: Question, visitor: string) => Promise<GoogleAnswer>,
): Promise<Response> {
  const headers = { 'Cache-Control': 'no-store' }
  const asked = schema.safeParse(await request.json().catch(() => null))
  if (!asked.success) return Response.json(null, { status: 400, headers })
  // Vercel writes this header itself, so a visitor can't invent one.
  const visitor = request.headers.get('x-forwarded-for') ?? ''
  const answer = await find(asked.data, visitor).catch(() => null)
  return Response.json(answer, { headers })
}
