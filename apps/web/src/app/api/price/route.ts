import type { NextRequest } from 'next/server'
import { z } from 'zod'
import { listBooks } from '@/lib/books'
import { findPrice } from '@/lib/google-books'
import { answerForShops } from '@/lib/shop-answer'

const question = z.object({ id: z.int().positive().max(2_147_483_647) })

/** The price of one of our books as a Google Play e-book. Only after a press. */
export const POST = (request: NextRequest) =>
  answerForShops(request, question, async ({ id }, visitor) => {
    const [book] = await listBooks([id])
    return book ? findPrice(book, visitor) : []
  })
