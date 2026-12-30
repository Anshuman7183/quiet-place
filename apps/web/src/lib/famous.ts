import { cacheLife } from 'next/cache'
import { z } from 'zod'
import { readDatabase } from './supabase'

/** The ids of the Famous Books. Robots may open these book pages and no others. */
export async function readFamousIds(): Promise<number[]> {
  'use cache'
  cacheLife('weeks')
  const rows = await readDatabase('book_filters', {
    select: 'book_id',
    is_famous: 'is.true',
    is_adult: 'is.false',
    order: 'book_id',
  })
  return z
    .array(z.object({ book_id: z.int() }))
    .parse(rows ?? [])
    .map(({ book_id }) => book_id)
}
