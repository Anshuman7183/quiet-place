import { cacheLife } from 'next/cache'
import { z } from 'zod'
import { readDatabase } from './supabase'
import type { Lifetime } from './time'

export type Writer = Lifetime & {
  about: boolean // the years are not certain
  id: number
  name: string
  book: { id: number; title: string; genre: string | null } // the most read one
}

const WRITERS = 150

/** The answer of the database function writers_alive. */
export const writersAliveSchema = z.object({
  total: z.int(),
  writers: z.array(
    z.object({
      id: z.int(),
      name: z.string(),
      birth: z.int(),
      death: z.int(),
      about: z.boolean(), // the years are not certain
      books: z.int(),
      book: z.object({
        id: z.int(),
        title: z.string(),
        genre: z.string().nullable(),
      }),
    }),
  ),
})

/** The most read writers whose years we know, in the order of their births. */
export async function readWriters(): Promise<Writer[]> {
  'use cache' // the home page and all book pages share one answer
  cacheLife('days')
  const answer = writersAliveSchema.parse(
    // Without a year it is about everybody.
    (await readDatabase('rpc/writers_alive', {
      page_size: String(WRITERS),
    })) ?? { total: 0, writers: [] },
  )
  return answer.writers
    .map(({ id, name, birth, death, about, book }) => {
      return { id, name, birth, death, about, book }
    })
    .sort((a, b) => a.birth - b.birth || a.death - b.death)
}
