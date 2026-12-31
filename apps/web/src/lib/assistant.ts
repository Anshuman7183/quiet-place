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
// Why nobody answered: the service, the country of the reader, or the access code.
export type NoAnswer =
  'asleep' | 'elsewhere' | 'needs-code' | 'wrong-code' | 'too-many-tries'

/**
 * Who may use the assistant: everybody, only people with an access code, or nobody.
 * "elsewhere" is a country in which Google doesn't allow its free plan.
 */
export type Mode = 'open' | 'code' | 'off' | 'elsewhere'
const doorSchema = z.object({ mode: z.enum(['open', 'code', 'off']) })

type Question = {
  code: string // empty while none is needed
  id: number
  question: string
  passages: Passage[]
  readUntil: number | null // null searches the whole book
}

const url = process.env.NEXT_PUBLIC_AI_SERVICE_URL

const refusal = (response: Response, code: string): NoAnswer =>
  response.status === 401
    ? code
      ? 'wrong-code'
      : 'needs-code'
    : response.status === 429
      ? 'too-many-tries'
      : 'asleep'

/**
 * Calls our service, and wakes it first. What a reader types is in the body and never
 * in an address, because addresses are written into logs.
 */
async function call(
  path: '/ask' | '/code' | '/door',
  body: object | null,
  cancel: AbortSignal,
  onWaking: () => void,
): Promise<Response | 'asleep' | 'elsewhere'> {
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
    return await fetch(`${url}${path}`, {
      ...(body && {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }),
      signal: AbortSignal.any([cancel, AbortSignal.timeout(90_000)]),
    })
  } catch {
    return 'asleep'
  } finally {
    clearTimeout(slow)
  }
}

/** Null if the service doesn't answer. Sends nothing that a reader typed. */
export async function readMode(cancel: AbortSignal): Promise<Mode | null> {
  const response = await call('/door', null, cancel, () => {})
  if (response === 'elsewhere') return 'elsewhere'
  if (typeof response === 'string' || !response.ok) return null
  const door = doorSchema.safeParse(await response.json().catch(() => null))
  return door.success ? door.data.mode : null
}

/** Asks our service whether an access code is right. */
export async function checkCode(
  code: string,
  cancel: AbortSignal,
  onWaking: () => void,
): Promise<'right' | NoAnswer> {
  const response = await call('/code', { code }, cancel, onWaking)
  if (typeof response === 'string') return response
  return response.ok ? 'right' : refusal(response, code)
}

/**
 * Asks our service. It gets only the numbers of the passages and takes their words
 * from the book itself. `onWaking` is called if it was asleep.
 */
export async function askAssistant(
  { code, id, question, passages, readUntil }: Question,
  cancel: AbortSignal,
  onWaking: () => void,
): Promise<Answer | NoAnswer> {
  const body = {
    code,
    book: id,
    question,
    passages: passages.map(({ first, last }) => [first, last]),
    read_until: readUntil,
  }
  const response = await call('/ask', body, cancel, onWaking)
  if (typeof response === 'string') return response
  if (!response.ok) return refusal(response, code)
  const answer = answerSchema.safeParse(await response.json().catch(() => null))
  return answer.success ? answer.data : 'asleep'
}
