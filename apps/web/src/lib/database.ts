import { bookSchema } from '@quiet-place/shared'
import { z } from 'zod'

export type ServiceState = 'working' | 'down' | 'not-set-up'

const answerSchema = z.array(bookSchema.pick({ id: true }))

/** Reads one book id with the public key, the same way every page will. */
export async function checkDatabase(): Promise<ServiceState> {
  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_PUBLISHABLE_KEY
  if (!url || !key) return 'not-set-up'

  try {
    const response = await fetch(`${url}/rest/v1/books?select=id&limit=1`, {
      headers: { apikey: key },
      signal: AbortSignal.timeout(5_000),
    })
    // An empty list is fine: it means the table is there and readable.
    const answer = answerSchema.safeParse(await response.json())
    return response.ok && answer.success ? 'working' : 'down'
  } catch {
    return 'down'
  }
}
