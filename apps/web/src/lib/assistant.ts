import { z } from 'zod'
import type { Passage } from './book-text/find-passages'
import { waitForService } from './wait-for-service'

const answerSchema = z.object({
  // "passages": the assistant has no answer that it can prove with a quote.
  status: z.enum(['answer', 'not_in_book', 'passages', 'limit']),
  answer: z.string(),
  quotes: z.array(z.object({ block: z.number().int(), text: z.string() })),
})
export type Answer = z.infer<typeof answerSchema>
export type NoAnswer = 'asleep' | 'elsewhere' // the service, or the reader

type Question = {
  id: number
  question: string
  passages: Passage[]
  readUntil: number | null // null searches the whole book
}

const url = process.env.NEXT_PUBLIC_AI_SERVICE_URL

/**
 * Asks our service. It gets only the numbers of the passages and takes their words
 * from the book itself. `onWaking` is called if it was asleep.
 */
export async function askAssistant(
  { id, question, passages, readUntil }: Question,
  cancel: AbortSignal,
  onWaking: () => void,
): Promise<Answer | NoAnswer> {
  if (!url) return 'asleep'
  const slow = setTimeout(onWaking, 3_000)
  try {
    const place = await fetch('/api/assistant', { signal: cancel })
    const { isAllowed } = (await place.json()) as { isAllowed: boolean }
    if (!isAllowed) return 'elsewhere'
    const isAwake = await waitForService(`${url}/health`, cancel, {
      giveUpAfterMs: 120_000,
    })
    clearTimeout(slow)
    if (!isAwake) return 'asleep'
    const response = await fetch(`${url}/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        book: id,
        question,
        passages: passages.map(({ first, last }) => [first, last]),
        read_until: readUntil,
      }),
      signal: AbortSignal.any([cancel, AbortSignal.timeout(90_000)]),
    })
    return response.ok ? answerSchema.parse(await response.json()) : 'asleep'
  } catch {
    return 'asleep'
  } finally {
    clearTimeout(slow)
  }
}
