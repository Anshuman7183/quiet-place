import type { NextRequest } from 'next/server'

// Google allows its free plan for people in these countries only to test, and not in
// a website for others: https://ai.google.dev/gemini-api/terms ("Unpaid Services").
const NOT_IN = new Set(
  (
    'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE ' +
    'IS LI NO CH GB'
  ).split(' '),
)

/** Whether the assistant may answer where the reader is. Vercel knows the country. */
export function GET(request: NextRequest) {
  const country = request.headers.get('x-vercel-ip-country') ?? ''
  return Response.json(
    { isAllowed: !NOT_IN.has(country) },
    { headers: { 'Cache-Control': 'private, no-store' } },
  )
}
