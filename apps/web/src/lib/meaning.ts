import { z } from 'zod'
import { waitForService } from './wait-for-service'

const HOW_MANY = 10
const answerSchema = z.object({ books: z.array(z.int().positive()) })
const url = process.env.NEXT_PUBLIC_AI_SERVICE_URL

/**
 * The books whose summaries fit a description, without those that are on the page
 * already. Throws if the service doesn't answer.
 */
export async function findByMeaning(
  words: string,
  shown: number[],
  cancel: AbortSignal,
): Promise<number[]> {
  if (!url) throw new Error('The AI service is not connected.')
  const isAwake = await waitForService(`${url}/health`, cancel, {
    giveUpAfterMs: 120_000,
  })
  if (!isAwake) throw new Error('The AI service is asleep.')
  const response = await fetch(
    `${url}/meaning?${new URLSearchParams({ q: words })}`,
    { signal: AbortSignal.any([cancel, AbortSignal.timeout(40_000)]) },
  )
  if (!response.ok) throw new Error(`The service answered ${response.status}`)
  const { books } = answerSchema.parse(await response.json())
  return books.filter((id) => !shown.includes(id)).slice(0, HOW_MANY)
}
