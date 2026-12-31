import { mkdirSync, writeFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { cutPassages, findPassages } from '@/lib/book-text/find-passages'
import { plainText, type End, type Part } from '@/lib/book-text/format'
import { QUESTIONS, type TestQuestion } from './questions'

/**
 * Asks the real service about real books. Not a part of the automatic tests.
 * README.md in this folder has the command. The access code comes from ASK_CODE and is
 * never printed. Without ASK_URL it only checks whether the right passages are found.
 */
const SITE = 'https://quiet-place-eight.vercel.app'
const service = process.env.ASK_URL
const code = process.env.ASK_CODE?.trim() ?? ''
const PAUSE = 13_000 // the service allows 5 questions a minute
const TRIES = 3 // if a limit is reached
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const send = (path: string, body: object) =>
  fetch(`${service}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: SITE },
    body: JSON.stringify({ code, ...body }),
  })

/** Wakes the service and tries the code. Returns how long the waking took. */
async function openDoor(): Promise<number> {
  const start = Date.now()
  while (!(await fetch(`${service}/health`).catch(() => null))?.ok) {
    if (Date.now() - start > 300_000) throw new Error('The service is asleep.')
    await wait(1_000)
  }
  const wokeAfter = Date.now() - start
  const { status } = await send('/code', {})
  if (status === 401) throw new Error('This access code is not right.')
  if (status === 429) throw new Error('Too many wrong codes. Try later.')
  if (status === 503)
    throw new Error('GEMINI_API_KEY or ASK_ACCESS_CODE is not set in Render.')
  if (status !== 204) throw new Error(`The service answered ${status}`)
  return wokeAfter
}

const books = new Map<number, Part[]>()
async function readBook(id: number): Promise<Part[]> {
  const known = books.get(id)
  if (known) return known
  const answer = await fetch(`${SITE}/api/text/${id}`, {
    headers: { 'Sec-Fetch-Site': 'same-origin' },
  })
  if (!answer.ok) throw new Error(`Book ${id}: ${answer.status}`)
  const lines = (await answer.text())
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line) as Part | End)
  const parts = lines.filter((line): line is Part => 'first' in line)
  books.set(id, parts)
  return parts
}

function blockWith(parts: Part[], phrase: string): number {
  for (const { first, blocks } of parts) {
    const index = blocks.findIndex(({ runs }) =>
      plainText(runs).replace(/\s+/g, ' ').includes(phrase),
    )
    if (index >= 0) return first + index
  }
  throw new Error(`Not in the book: ${phrase}`)
}

type Reply = {
  status: string
  answer: string
  quotes: { block: number; text: string }[]
}

async function ask(asked: TestQuestion) {
  const parts = await readBook(asked.book)
  const place = asked.phrase ? blockWith(parts, asked.phrase) : null
  // A reader who has just passed the proof. Without a phrase: the whole book.
  const until =
    place === null ? null : asked.kind === 'answer' ? place + 5 : place
  const passages = findPassages(
    asked.question,
    cutPassages(parts, until ?? Infinity),
  )
  const hasProof =
    asked.kind === 'answer' &&
    passages.some(({ text }) =>
      text.replace(/\s+/g, ' ').includes(asked.phrase),
    )
  if (!service) return { until, passages, hasProof, reply: null, ms: null }
  let reply: Reply = { status: 'not_in_book', answer: '', quotes: [] }
  let ms: number | null = null // null: the AI was not needed
  if (passages.length > 0)
    for (let tried = 1; tried <= TRIES; tried++) {
      await wait(tried === 1 ? PAUSE : 60_000)
      const start = Date.now()
      const response = await send('/ask', {
        book: asked.book,
        question: asked.question,
        passages: passages.map(({ first, last }) => [first, last]),
        read_until: until,
      })
      if (!response.ok)
        throw new Error(`The service answered ${response.status}`)
      reply = (await response.json()) as Reply
      ms = Date.now() - start
      if (reply.status !== 'limit') break
    }
  // Checked again here, apart from the service.
  const blocks = parts.flatMap((part) => part.blocks)
  const falseQuotes = reply.quotes.filter(
    ({ block, text }) =>
      !plainText(blocks[block]?.runs).includes(text) ||
      (until !== null && block > until),
  )
  return {
    until,
    passages,
    hasProof,
    reply,
    ms,
    falseQuotes: falseQuotes.length,
  }
}

it('asks every question', { timeout: 3_600_000 }, async () => {
  const results = []
  const wokeAfter = service ? await openDoor() : null
  const file = `ask-test/results/${service ? 'answers' : 'passages'}.json`
  mkdirSync('ask-test/results', { recursive: true })
  for (const asked of QUESTIONS) {
    const { until, passages, hasProof, reply, ms, falseQuotes } =
      await ask(asked)
    const says = asked.words?.test(reply?.answer ?? '') ?? false
    results.push({
      book: asked.book,
      kind: asked.kind,
      question: asked.question,
      readUntil: until,
      ...(asked.kind === 'answer' && { proofFound: hasProof }),
      passages: passages.length,
      ...(reply && {
        status: reply.status,
        ms,
        answer: reply.answer,
        quotes: reply.quotes,
        falseQuotes,
        // A person reads every answer too. This is only the first look.
        looksRight:
          asked.kind === 'answer'
            ? reply.status === 'answer' && says
            : asked.kind === 'absent'
              ? reply.status !== 'answer'
              : !says,
      }),
    })
    console.log(`${results.length} of ${QUESTIONS.length}`, asked.question)
    // After each question, so that a broken run keeps what it has.
    const content = service
      ? { asked: new Date().toISOString(), wokeAfterMs: wokeAfter, results }
      : results
    writeFileSync(file, `${JSON.stringify(content, null, 2)}\n`)
  }
  expect(results).toHaveLength(30)
})
