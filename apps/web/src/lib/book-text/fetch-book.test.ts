import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { GET } from '@/app/api/text/[id]/route'
import { readLines } from './read-lines'
import type { Part } from './format'

const fetchMock = vi.fn<typeof fetch>()
let rights = 'eligible'
let book: () => Response

beforeEach(() => {
  rights = 'eligible'
  book = () => new Response('<h1>A Title</h1><p>Some words.</p>')
  vi.stubEnv('SUPABASE_URL', 'https://db.test')
  vi.stubEnv('SUPABASE_PUBLISHABLE_KEY', 'test-key')
  vi.stubGlobal('fetch', fetchMock)
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
  fetchMock.mockImplementation((address) =>
    Promise.resolve(
      String(address).includes('db.test')
        ? Response.json([{ source: 'gutenberg', host_status: rights }])
        : book(),
    ),
  )
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
  fetchMock.mockReset()
})

const ask = (id: number | string, headers = {}, visitor = String(id)) =>
  GET(
    new NextRequest(`https://site.test/api/text/${id}`, {
      headers: {
        'sec-fetch-site': 'same-origin',
        'x-forwarded-for': visitor,
        ...headers,
      },
    }),
    { params: Promise.resolve({ id: String(id) }) },
  )
const mirror = () =>
  fetchMock.mock.calls
    .map(([address]) => String(address))
    .filter((address) => !address.includes('db.test'))

describe('the text of a book', () => {
  it('comes from the mirror, in lines, and may be kept by Vercel', async () => {
    const answer = await ask(84)
    expect(answer.headers.get('vercel-cdn-cache-control')).toMatch(/max-age=\d/)
    expect(
      (await answer.text())
        .trim()
        .split('\n')
        .map((l) => JSON.parse(l) as unknown),
    ).toEqual([
      {
        first: 0,
        blocks: [
          { kind: 'heading', level: 1, runs: ['A Title'] },
          { kind: 'text', runs: ['Some words.'] },
        ],
      },
      { parts: 1, blocks: 2 },
    ])
    expect(mirror()).toEqual([
      'https://gutenberg.pglaf.org/cache/epub/84/pg84-images.html',
    ])
  })

  it('is never fetched for robots, for other sites or without the right', async () => {
    expect((await ask(1, { 'user-agent': 'Googlebot/2.1' })).status).toBe(403)
    expect((await ask(1, { 'sec-fetch-site': 'cross-site' })).status).toBe(403)
    expect((await ask('1;2')).status).toBe(404)
    rights = 'link_only'
    const answer = await ask(1)
    expect(answer.status).toBe(404)
    expect(answer.headers.get('cache-control')).toBe('no-store')
    expect(mirror()).toEqual([])
  })

  it('stops a visitor after ten different books in a minute', async () => {
    for (let id = 1; id <= 10; id++)
      expect((await ask(id, {}, 'fast')).status).toBe(200)
    expect((await ask(11, {}, 'fast')).status).toBe(429)
    expect((await ask(3, {}, 'fast')).status).toBe(200)
    expect((await ask(11, {}, 'other')).status).toBe(200)
  })

  it('refuses a file that is too large, missing or empty', async () => {
    book = () =>
      new Response('x', { headers: { 'content-length': '99000000' } })
    expect((await ask(2)).status).toBe(404)
    book = () => new Response(null, { status: 404 })
    expect((await ask(2)).status).toBe(404)
    book = () => new Response(null, { status: 500 })
    expect((await ask(2)).status).toBe(502)
    book = () => new Response('<img src="a.png">')
    await expect((await ask(2)).text()).rejects.toThrow('No text')
  })

  it('breaks off when the mirror breaks off, so nobody keeps half a book', async () => {
    book = () =>
      new Response(
        new ReadableStream({
          start(controller) {
            controller.enqueue(new TextEncoder().encode('<p>Half</p>'))
          },
          pull: (controller) => controller.error(new Error('gone')),
        }),
      )
    await expect((await ask(5)).text()).rejects.toThrow()
  })
})

describe('reading the lines in the browser', () => {
  const read = async (answer: Response) => {
    fetchMock.mockResolvedValue(answer)
    const parts: Part[] = []
    const signal = new AbortController().signal
    const end = await readLines(84, 0, signal, (part) => parts.push(part))
    return [parts.length, end]
  }
  it('knows a whole book from a broken one', async () => {
    const part = '{"first":0,"blocks":[]}\n'
    expect(await read(new Response(`${part}{"parts":1,"blocks":0}\n`))).toEqual(
      [1, { parts: 1, blocks: 0 }],
    )
    expect(await read(new Response(part))).toEqual([1, 'broken'])
    expect(await read(new Response('<html>'))).toEqual([0, 'broken'])
    expect(await read(new Response(null, { status: 429 }))).toEqual([0, 'busy'])
    expect(await read(new Response(null, { status: 404 }))).toEqual([0, 'gone'])
  })
})
