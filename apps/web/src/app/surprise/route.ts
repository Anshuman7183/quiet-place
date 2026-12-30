import { redirect } from 'next/navigation'
import { z } from 'zod'
import { readDatabase } from '@/lib/supabase'

/** Opens one of the 1,000 most read books, another one each time. */
export async function GET(): Promise<never> {
  const id = await readDatabase('rpc/surprise', {})
    .then((answer) => z.int().positive().parse(answer))
    .catch(() => null)
  redirect(id ? `/book/${id}` : '/browse?sort=most-read')
}
