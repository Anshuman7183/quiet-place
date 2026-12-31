import { cacheLife } from 'next/cache'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { readMoreBy, readSimilar, readWholeBook } from './book-page'

vi.mock('next/cache', () => ({ cacheLife: vi.fn() }))
const fetchMock = vi.fn<typeof fetch>()

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock)
  vi.stubEnv('SUPABASE_URL', 'https://db.test')
  vi.stubEnv('SUPABASE_PUBLISHABLE_KEY', 'test-key')
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.mocked(cacheLife).mockReset()
  fetchMock.mockReset()
})

const answer = {
  id: 2701,
  title: 'Moby Dick; Or, The Whale',
  original_title: null,
  language: 'en',
  source: 'gutenberg',
  source_id: '2701',
  release_date: null,
  rights: null,
  summary: null,
  summary_source: null,
  subjects: null,
  reading_ease: null,
  word_count: null,
  primary_genre: 'adventure',
  host_status: 'link_only',
  host_reason: 'Test',
  content_revision: null,
  scan_id: null,
  print_year: null,
  popularity: 9,
  is_famous: true,
  genres: ['adventure'],
  people: [],
  persons: [
    {
      id: 7,
      name: 'Herman Melville',
      role: 'author',
      birth_year: 1819,
      death_year: 1891,
      years_are_guess: false,
    },
  ],
  genre_names: { adventure: 'Adventure' },
  is_adult: false,
  other_editions: [],
}
const card = (id: number, title: string, author: string) => ({
  id,
  title,
  authors: [author],
  language: 'en',
  primary_genre: 'adventure',
  editions: 1,
})
const busy = () => new Response('busy', { status: 500 })

describe('readWholeBook', () => {
  it('does not ask for an id that cannot exist', async () => {
    for (const id of ['0', '-1', '1.5', 'abc', '2147483648', '1; drop'])
      expect(await readWholeBook(id)).toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('tries once more, and then gives up', async () => {
    fetchMock.mockResolvedValueOnce(busy())
    fetchMock.mockResolvedValueOnce(Response.json(answer))
    expect((await readWholeBook('2701'))?.authors).toEqual(['Herman Melville'])
    fetchMock.mockImplementation(() => Promise.resolve(busy()))
    await expect(readWholeBook('2701')).rejects.toThrow()
    // 2 for the first book. The second one asks twice, each time with a second try.
    expect(fetchMock).toHaveBeenCalledTimes(6)
  })

  it('looks again soon for a book that is not there yet', async () => {
    fetchMock.mockResolvedValue(Response.json(null))
    expect(await readWholeBook('3')).toBeNull()
    expect(cacheLife).toHaveBeenCalledWith('hours')
  })
})

describe('the rows below a book', () => {
  it('never keeps a failed answer', async () => {
    fetchMock.mockResolvedValue(busy())
    expect(await readMoreBy(7, 2701)).toBeNull()
    expect(vi.mocked(cacheLife).mock.calls).toEqual([['seconds']])
  })

  it('has books of the same time first, each with its reason', async () => {
    fetchMock.mockImplementation((address) => {
      if (String(address).includes('open_book'))
        return Promise.resolve(Response.json(answer))
      const isSameTime = String(address).includes('lived=4')
      return Promise.resolve(
        Response.json(
          isSameTime
            ? [card(120, 'Treasure Island', 'Robert Louis Stevenson')]
            : [card(5, 'Typee', 'Herman Melville'), card(6, 'Kim', 'Kipling')],
        ),
      )
    })
    const book = await readWholeBook('2701')
    const similar = book && (await readSimilar(book))
    expect(similar?.map(({ book, reason }) => [book.id, reason])).toEqual([
      [120, 'Also Adventure, by a writer of the 1800s'],
      [6, 'Also Adventure'],
    ])
  })
})
