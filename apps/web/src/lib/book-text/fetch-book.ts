import { z } from 'zod'
import { readDatabase } from '../supabase'
import { BookCleaner } from './clean'
import type { Part } from './format'

/**
 * Project Gutenberg's own mirror, from its list of mirrors. Its rules send programs
 * to a mirror, and never to www.gutenberg.org. This one also has the tidy HTML that
 * Gutenberg makes of every book.
 */
const MIRROR = 'https://gutenberg.pglaf.org/cache/epub'

const LARGEST_FILE = 12_000_000 // bytes
const LARGEST_ANSWER = 9_500_000 // Vercel keeps no answer above 10 MB
const FIRST_WORDS_WITHIN = 15_000
const ALL_WITHIN = 110_000

/** Only these may be shown on our own pages. */
export const mayRead = (book: { source: string; host_status: string }) =>
  book.source === 'gutenberg' && book.host_status !== 'link_only'

const rightsSchema = z
  .array(z.object({ source: z.string(), host_status: z.string() }))
  .max(1)

/** Asks the database again, because the address of the text can be opened directly. */
export async function isOpenBook(id: number): Promise<boolean> {
  const rows = await readDatabase('books', {
    select: 'source,host_status',
    id: `eq.${id}`,
  })
  const [book] = rightsSchema.parse(rows ?? [])
  return book !== undefined && mayRead(book)
}

/**
 * Fetches one book and gives back its parts, one line of JSON each, while it is still
 * arriving. If anything goes wrong on the way, the answer breaks off without the last
 * line, so half a book is never taken for a whole one. Null if there is no such file.
 */
export async function fetchBook(
  id: number,
): Promise<ReadableStream<Uint8Array> | null> {
  const stop = new AbortController()
  const slow = () => stop.abort(new Error('The mirror is too slow'))
  let timer = setTimeout(slow, FIRST_WORDS_WITHIN)
  const response = await fetch(`${MIRROR}/${id}/pg${id}-images.html`, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; library-reader/1.0)' },
    cache: 'no-store',
    redirect: 'error',
    signal: stop.signal,
  }).finally(() => clearTimeout(timer))
  if (response.status === 404) return null
  if (!response.ok || !response.body)
    throw new Error(`The mirror answered ${response.status}`)
  if (Number(response.headers.get('content-length')) > LARGEST_FILE) {
    await response.body.cancel()
    return null
  }

  timer = setTimeout(slow, ALL_WITHIN)
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  const encoder = new TextEncoder()
  let read = 0
  let sent = 0
  let lines: string[] = []
  const cleaner = new BookCleaner((part: Part) =>
    lines.push(`${JSON.stringify(part)}\n`),
  )
  return new ReadableStream({
    async pull(controller) {
      try {
        while (lines.length === 0) {
          const { done, value } = await reader.read()
          if (done) {
            clearTimeout(timer)
            cleaner.write(decoder.decode())
            const end = cleaner.end()
            if (end.blocks === 0) throw new Error('No text in this file')
            lines.push(`${JSON.stringify(end)}\n`)
            controller.enqueue(encoder.encode(lines.join('')))
            controller.close()
            return
          }
          read += value.byteLength
          if (read > LARGEST_FILE) throw new Error('This file is too large')
          cleaner.write(decoder.decode(value, { stream: true }))
        }
        const bytes = encoder.encode(lines.join(''))
        lines = []
        sent += bytes.byteLength
        if (sent > LARGEST_ANSWER) throw new Error('This book is too large')
        controller.enqueue(bytes)
      } catch (error) {
        clearTimeout(timer)
        stop.abort()
        controller.error(error)
      }
    },
    cancel() {
      clearTimeout(timer)
      stop.abort()
    },
  })
}
