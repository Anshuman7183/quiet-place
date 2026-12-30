import { describeCover } from '@quiet-place/shared'
import { cacheLife } from 'next/cache'
import { readWriters } from '@/lib/writers'

/** The covers for "Walk through time", by the id of the book. */
export async function GET() {
  return Response.json(await covers())
}

async function covers() {
  'use cache'
  cacheLife('days')
  const writers = await readWriters()
  return Object.fromEntries(
    writers.map(({ name, book }) => [
      book.id,
      describeCover({ ...book, author: name }),
    ]),
  )
}
