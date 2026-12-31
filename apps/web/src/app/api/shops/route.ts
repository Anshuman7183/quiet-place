import type { NextRequest } from 'next/server'
import { z } from 'zod'
import { askGoogle } from '@/lib/google-books'
import { answerForShops } from '@/lib/shop-answer'

const question = z.object({ words: z.string().trim().min(2).max(100) })

/** Books that we don't have, as Google Books finds them. Only after a press. */
export const POST = (request: NextRequest) =>
  answerForShops(request, question, ({ words }, visitor) =>
    askGoogle({ q: words, maxResults: '6' }, visitor),
  )
