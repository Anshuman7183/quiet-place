import { bookSchema } from '@quiet-place/shared'
import { z } from 'zod'
import { readDatabase } from './supabase'

export type ServiceState = 'working' | 'down' | 'not-set-up'

const answerSchema = z.array(bookSchema.pick({ id: true }))

/** Reads one book id, the same way every page reads the catalogue. */
export async function checkDatabase(): Promise<ServiceState> {
  try {
    const answer = await readDatabase('books', { select: 'id', limit: '1' })
    if (answer === null) return 'not-set-up'
    // An empty list is fine: it means the table is there and readable.
    return answerSchema.safeParse(answer).success ? 'working' : 'down'
  } catch {
    return 'down'
  }
}
