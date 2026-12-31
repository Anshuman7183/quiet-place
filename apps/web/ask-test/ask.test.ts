import { mkdirSync, writeFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { cutPassages, findPassages } from '@/lib/book-text/find-passages'
import { plainText, type End, type Part } from '@/lib/book-text/format'
import { QUESTIONS, type TestQuestion } from './questions'

/**
 * Asks the real service about real books. Not a part of the automatic tests.
 *   $env:ASK_URL = "https://quiet-place-ai.onrender.com"; pnpm --filter web ask-test
 * Without ASK_URL it only checks whether the right passages are found.
 */
const SITE = 'https://quiet-place-eight.vercel.app'
const service = process.env.ASK_URL
const PAUSE = 13_000 // the service allows 5 questions a minute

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
  if (!service) return { until, passages, hasProof, reply: null }
  let reply: Reply = { status: 'not_in_book', answer: '', quotes: [] }
  if (passages.length > 0) {
    await new Promise((resolve) => setTimeout(resolve, PAUSE))
    const response = await fetch(`${service}/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: SITE },
      body: JSON.stringify({
        book: asked.book,
        question: asked.question,
        passages: passages.map(({ first, last }) => [first, last]),
        read_until: until,
      }),
    })
    if (!response.ok) throw new Error(`The service answered ${response.status}`)
    reply = (await response.json()) as Reply
  }
  // Checked again here, apart from the service.
  const blocks = parts.flatMap((part) => part.blocks)
  const falseQuotes = reply.quotes.filter(
    ({ block, text }) =>
      !plainText(blocks[block]?.runs).includes(text) ||
      (until !== null && block > until),
  )
  return { until, passages, hasProof, reply, falseQuotes: falseQuotes.length }
}

it('asks every question', { timeout: 1_200_000 }, async () => {
  const results = []
  for (const asked of QUESTIONS) {
    const { until, passages, hasProof, reply, falseQuotes } = await ask(asked)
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
    console.log(JSON.stringify(results.at(-1)))
  }
  mkdirSync('ask-test/results', { recursive: true })
  writeFileSync(
    `ask-test/results/${service ? 'answers' : 'passages'}.json`,
    `${JSON.stringify(results, null, 2)}\n`,
  )
  expect(results).toHaveLength(30)
})
