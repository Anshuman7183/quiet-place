import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  languageName,
  parseSearch,
  readStats,
  searchBooks,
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
        language: 'en',
        genre: 'poetry',
        readable: 'yes',
        page: '3',
      }),
    ).toEqual({
      query: 'tagore',
      language: 'en',
      genre: 'poetry',
      readable: true,
      page: 3,
    })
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

describe('searchBooks', () => {
  const search = parseSearch({ q: 'jane & co', genre: 'romance' })

  it('sends only the filters that are set', async () => {
    fetchMock.mockResolvedValue(Response.json([]))
    expect(await searchBooks(search)).toEqual([])
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      'https://db.test/rest/v1/rpc/search_books?query=jane+%26+co&page=1&in_genre=romance',
    )
  })

  it('fails loudly when the database refuses', async () => {
    fetchMock.mockResolvedValue(Response.json({}, { status: 500 }))
    await expect(searchBooks(search)).rejects.toThrow('Database answered 500')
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
    const search = parseSearch({ q: 'sea', language: 'fr', readable: 'yes' })
    expect(searchLink(search, 2)).toBe(
      '/catalogue?q=sea&language=fr&readable=yes&page=2',
    )
  })
})

describe('languageName', () => {
  it('names known codes and keeps the rest', () => {
    expect(languageName('fr')).toBe('French')
    expect(languageName('!!')).toBe('!!')
  })
})
