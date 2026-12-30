import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  hasNextPage,
  languageName,
  languageTag,
  lifeYears,
  parseSearch,
  readBook,
  readStats,
  readingPlace,
  searchCatalogue,
  searchLink,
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

describe('parseSearch', () => {
  it('reads every part of the address', () => {
    expect(
      parseSearch({
        q: ' tagore ',
        genre: ['poetry', 'drama'],
        language: 'en',
        lived: '1800s',
        printed: ['1700s', '1700s'],
        place: 'archive',
        ease: 'easy',
        summary: 'yes',
        famous: 'yes',
        sort: 'oldest',
        page: '3',
      }),
    ).toEqual({
      query: 'tagore',
      genres: ['poetry', 'drama'],
      languages: ['en'],
      lived: ['1800s'],
      printed: ['1700s'],
      places: ['archive'],
      ease: ['easy'],
      summary: true,
      famous: true,
      sort: 'oldest',
      page: 3,
    })
  })

  it('ignores options that do not exist', () => {
    const search = parseSearch({
      genre: ['poetry},{', 'x'.repeat(50)],
      lived: '2500s',
      place: 'constructor',
      sort: 'random',
    })
    expect(searchLink(search, 1)).toBe('/catalogue?')
  })

  it('still understands old links', () => {
    expect(parseSearch({ readable: 'yes' }).places).toEqual(['quiet-place'])
  })

  it.each(['0', '-1', '1.5', 'x', '501', undefined])(
    'treats page %s as page 1',
    (page) => {
      expect(parseSearch({ page }).page).toBe(1)
    },
  )

  it('shortens a very long search', () => {
    expect(parseSearch({ q: 'a'.repeat(5000) }).query).toHaveLength(100)
  })
})

const answer = { total: 0, similar: 0, counts: {}, books: [] }

describe('searchCatalogue', () => {
  it('sends only the filters that are set', async () => {
    fetchMock.mockResolvedValue(Response.json(answer))
    const search = parseSearch({ q: 'jane & co', genre: ['romance', 'drama'] })
    expect(await searchCatalogue(search)).toEqual(answer)
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      'https://db.test/rest/v1/rpc/search_catalogue?query=jane+%26+co&sort=best&page=1&genres=%7Bromance%2Cdrama%7D',
    )
  })

  // On 28 December 2026 a genre or a language alone showed nothing.
  it('asks the database even without words', async () => {
    fetchMock.mockResolvedValue(Response.json(answer))
    await searchCatalogue(parseSearch({ language: 'fr' }))
    expect(fetchMock.mock.calls[0]?.[0]).toContain('query=&')
    expect(fetchMock.mock.calls[0]?.[0]).toContain('languages=%7Bfr%7D')
  })

  it('fails loudly when the database refuses', async () => {
    fetchMock.mockResolvedValue(Response.json({}, { status: 500 }))
    await expect(searchCatalogue(parseSearch({}))).rejects.toThrow(
      'Database answered 500',
    )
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

describe('searchLink', () => {
  it('keeps the filters', () => {
    const search = parseSearch({
      q: 'sea',
      language: ['fr', 'de'],
      sort: 'title',
    })
    expect(searchLink(search, 2)).toBe(
      '/catalogue?q=sea&language=fr&language=de&sort=title&page=2',
    )
  })
})

describe('hasNextPage', () => {
  it('stops after the last book', () => {
    const search = parseSearch({ page: '2' })
    expect(hasNextPage(search, 41)).toBe(true)
    expect(hasNextPage(search, 40)).toBe(false)
  })
})

describe('readingPlace', () => {
  it('links to the place that has the book', () => {
    expect(readingPlace({ id: 1342, scan_id: null }).address).toBe(
      'https://www.gutenberg.org/ebooks/1342',
    )
    expect(readingPlace({ id: 1000000007, scan_id: 'moon00grey' })).toEqual({
      name: 'Internet Archive',
      address: 'https://archive.org/details/moon00grey',
    })
  })
})

describe('lifeYears', () => {
  it('says only what is known', () => {
    expect(lifeYears(1775, 1817)).toBe('1775 to 1817')
    expect(lifeYears(-70, -19)).toBe('70 BC to 19 BC')
    expect(lifeYears(1850, null)).toBe('born 1850')
    expect(lifeYears(null, null)).toBe('')
  })
})

describe('languageName', () => {
  it('names known codes and keeps the rest', () => {
    expect(languageName('fr')).toBe('French')
    expect(languageName('pra')).toBe('Prakrit')
    expect(languageName('!!')).toBe('!!')
  })
})

describe('languageTag', () => {
  it('gives the code that browsers know', () => {
    expect(languageTag('fr')).toBe('fr')
    expect(languageTag('chu')).toBe('cu')
    expect(languageTag('!!')).toBeUndefined()
  })
})
