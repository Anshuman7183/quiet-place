import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { askGoogle, findPrice, isTooFast } from './google-books'
import { shopLinks, shopWords } from './shops'

const fetchMock = vi.fn<typeof fetch>()
let mayAsk = true
let items: object[] = []

beforeEach(() => {
  mayAsk = true
  items = []
  vi.stubEnv('SUPABASE_URL', 'https://db.test')
  vi.stubEnv('SUPABASE_PUBLISHABLE_KEY', 'test-key')
  vi.stubEnv('GOOGLE_BOOKS_API_KEY', 'google-test-key')
  vi.stubGlobal('fetch', fetchMock)
  fetchMock.mockImplementation((address) =>
    Promise.resolve(
      Response.json(String(address).includes('db.test') ? mayAsk : { items }),
    ),
  )
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  fetchMock.mockReset()
})

const volume = (title: string, author: string, sale: object = {}) => ({
  volumeInfo: {
    title,
    authors: [author],
    publishedDate: '2015-05-01',
    infoLink: 'http://books.google.co.in/books?id=1',
  },
  saleInfo: {
    country: 'IN',
    saleability: 'FOR_SALE',
    retailPrice: { amount: 49, currencyCode: 'INR' },
    ...sale,
  },
})
const dracula = { title: 'Dracula', authors: ['Bram Stoker'] }
const asked = () => fetchMock.mock.calls.map(([address]) => String(address))

describe('Google Books', () => {
  it('is never asked without a key, or when the day is used up', async () => {
    vi.stubEnv('GOOGLE_BOOKS_API_KEY', '')
    expect(await askGoogle({ q: 'x' }, 'a')).toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()
    vi.stubEnv('GOOGLE_BOOKS_API_KEY', 'google-test-key')
    mayAsk = false
    expect(await askGoogle({ q: 'x' }, 'a')).toBeNull()
    expect(asked().filter((url) => url.includes('googleapis'))).toEqual([])
  })

  it('asks for India, and keeps the key out of the address', async () => {
    await askGoogle({ q: 'x' }, 'b')
    const url = asked().at(-1)
    expect(url).toContain('country=IN')
    expect(url).not.toContain('google-test-key')
  })

  it('takes the first e-book on sale that is this book', async () => {
    items = [
      volume('Dracula’s Guest', 'Bram Stoker'),
      volume('Dracula', 'Somebody Else'),
      volume('Dracula', 'Bram Stoker', { saleability: 'NOT_FOR_SALE' }),
      volume('Dracula: A Mystery Story', 'Bram Stoker'),
      volume('Dracula', 'Bram Stoker', {
        retailPrice: { amount: 1, currencyCode: 'INR' },
      }),
    ]
    const found = await findPrice(dracula, 'c')
    expect(found).toEqual([
      {
        title: 'Dracula: A Mystery Story',
        authors: ['Bram Stoker'],
        year: '2015',
        link: 'https://books.google.co.in/books?id=1',
        price: '₹49.00',
      },
    ])
  })

  it('shows no price of another country, and never guesses one', async () => {
    items = [
      volume('Dracula', 'Bram Stoker', { country: 'US' }),
      volume('Dracula', 'Bram Stoker', { retailPrice: undefined }),
    ]
    expect(await findPrice(dracula, 'd')).toEqual([])
  })

  it('gives up quietly when Google fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    fetchMock.mockImplementation((address) =>
      Promise.resolve(
        String(address).includes('db.test')
          ? Response.json(true)
          : new Response('', { status: 429 }),
      ),
    )
    expect(await findPrice(dracula, 'e')).toBeNull()
  })

  it('answers one visitor 6 times a minute', () => {
    const tries = Array.from({ length: 7 }, () => isTooFast('f', 1_000))
    expect(tries).toEqual([...Array<boolean>(6).fill(false), true])
    expect(isTooFast('g', 1_000)).toBe(false)
    expect(isTooFast('f', 62_000)).toBe(false)
  })
})

describe('shop links', () => {
  it('search for the short title and the first writer', () => {
    expect(
      shopWords({
        title: 'Moby Dick; Or, The Whale',
        authors: ['Herman Melville', 'B'],
      }),
    ).toBe('Moby Dick Herman Melville')
    expect(shopWords({ title: 'Sagas', authors: ['Ann Lee (editor)'] })).toBe(
      'Sagas Ann Lee',
    )
  })

  it('have no code that earns money', () => {
    for (const [, address] of shopLinks('War & Peace')) {
      expect(address).toContain('War%20%26%20Peace')
      expect(address).not.toMatch(/tag=|affid|ref=/)
    }
  })
})
