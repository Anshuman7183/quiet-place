import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { parseSearch } from './browse'
import {
  readBook,
  readStats,
  readSummaries,
  searchCatalogue,
  suggestBooks,
} from './catalogue'

const fetchMock = vi.fn<typeof fetch>()

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock)
  vi.stubEnv('SUPABASE_URL', 'https://db.test')
  vi.stubEnv('SUPABASE_PUBLISHABLE_KEY', 'test-key')
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  fetchMock.mockReset()
})

const answer = { total: 0, similar: 0, counts: {}, books: [] }

describe('searchCatalogue', () => {
  it('sends only the filters that are set', async () => {
    fetchMock.mockResolvedValue(Response.json(answer))
    const search = parseSearch({ q: 'jane & co', genre: ['romance', 'drama'] })
    expect(await searchCatalogue(search)).toEqual(answer)
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      'https://db.test/rest/v1/rpc/search_catalogue?query=jane+%26+co&sort=best&genres=%7Bromance%2Cdrama%7D&page=1',
    )
  })

  // On 28 December 2026 a genre or a language alone showed nothing.
  it('asks the database even without words', async () => {
    fetchMock.mockResolvedValue(Response.json(answer))
    await searchCatalogue(parseSearch({ language: 'fr' }))
    expect(fetchMock.mock.calls[0]?.[0]).toContain('query=&')
    expect(fetchMock.mock.calls[0]?.[0]).toContain('languages=%7Bfr%7D')
  })

  it('shows the most read books if there are no words', async () => {
    fetchMock.mockResolvedValue(Response.json(answer))
    await searchCatalogue(parseSearch({}))
    expect(fetchMock.mock.calls[0]?.[0]).toContain('sort=most-read')
  })

  it('fills a shelf with two pages', async () => {
    fetchMock.mockImplementation(() => Promise.resolve(Response.json(answer)))
    await searchCatalogue(parseSearch({ view: 'shelf', page: '2' }))
    expect(
      fetchMock.mock.calls.map(
        ([address]) => /&page=\d+/.exec(String(address))?.[0],
      ),
    ).toEqual(['&page=3', '&page=4'])
  })

  it('asks for books for adults only if somebody wants them', async () => {
    fetchMock.mockImplementation(() => Promise.resolve(Response.json(answer)))
    await searchCatalogue(parseSearch({}))
    await searchCatalogue(parseSearch({ adult: 'yes' }))
    const [first, second] = fetchMock.mock.calls.map(([url]) => String(url))
    expect(first).not.toContain('adult')
    expect(second).toContain('adult=true')
  })

  it('fails loudly when the database refuses', async () => {
    fetchMock.mockResolvedValue(Response.json({}, { status: 500 }))
    await expect(searchCatalogue(parseSearch({}))).rejects.toThrow(
      'Database answered 500',
    )
  })
})

describe('suggestBooks', () => {
  const book = { id: 345, title: 'Dracula', authors: [], primary_genre: null }

  it('asks for books that begin that way, and nothing else', async () => {
    fetchMock.mockResolvedValue(Response.json([book]))
    expect(await suggestBooks('dracu')).toEqual([book])
    expect(fetchMock.mock.calls.map(([address]) => address)).toEqual([
      'https://db.test/rest/v1/rpc/suggest_books?query=dracu',
    ])
  })

  it('searches only if nothing begins that way, without adult books', async () => {
    const found = {
      ...book,
      language: 'en',
      host_status: 'link_only',
      source: 'gutenberg',
      scan_id: null,
      print_year: null,
      popularity: 1,
      is_similar: true,
      is_adult: false,
    }
    fetchMock.mockResolvedValueOnce(Response.json([])).mockResolvedValueOnce(
      Response.json({
        ...answer,
        books: [{ ...found, id: 1, is_adult: true }, found],
      }),
    )
    expect((await suggestBooks('dracual')).map(({ id }) => id)).toEqual([345])
  })
})

describe('readBook', () => {
  it.each(['0', '-5', '1e3', 'abc', '99999999999', '2147483648', '1; drop'])(
    'does not ask the database about "%s"',
    async (id) => {
      expect(await readBook(id)).toBeNull()
      expect(fetchMock).not.toHaveBeenCalled()
    },
  )

  it('is null if there is no such book', async () => {
    fetchMock.mockResolvedValue(Response.json(null))
    expect(await readBook('1000045804')).toBeNull()
  })
})

describe('readStats', () => {
  it('is null before the first load', async () => {
    fetchMock.mockResolvedValue(Response.json([]))
    expect(await readStats()).toBeNull()
  })
})

describe('readSummaries', () => {
  it('leaves out books without one', async () => {
    fetchMock.mockResolvedValue(
      Response.json([
        { id: 1, summary: 'A whale.', summary_source: 'open_library' },
        { id: 2, summary: null, summary_source: null },
      ]),
    )
    expect(await readSummaries([1, 2])).toEqual(
      new Map([[1, { text: 'A whale.', source: 'open_library' }]]),
    )
  })
})
