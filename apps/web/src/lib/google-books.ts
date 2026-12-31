import { z } from 'zod'
import { changeDatabase } from './supabase'
import { sameness } from './titles'

/** A book as Google describes it. We show it and keep nothing. */
export type GoogleBook = {
  title: string
  authors: string[]
  year: string | null
  link: string // its page at Google Books
  price: string | null // of the e-book, in India
}

/** Null if we may not ask, or if Google gives no answer. Then the shop links are enough. */
export type GoogleAnswer = GoogleBook[] | null

const MOST_A_MINUTE = 6 // questions of one visitor
const MOST_VISITORS = 1000

const volumeSchema = z.object({
  volumeInfo: z.object({
    title: z.string(),
    authors: z.array(z.string()).default([]),
    publishedDate: z.string().optional(),
    infoLink: z.url({ protocol: /^https?$/ }),
  }),
  saleInfo: z
    .object({
      country: z.string().optional(),
      saleability: z.string().optional(),
      retailPrice: z
        .object({ amount: z.number(), currencyCode: z.string().length(3) })
        .optional(),
    })
    .optional(),
})
const answerSchema = z.object({ items: z.array(volumeSchema).default([]) })

/** Only what Google says about India. Everything else is "no price". */
function priceOf(sale: z.infer<typeof volumeSchema>['saleInfo']) {
  const { country, saleability, retailPrice } = sale ?? {}
  if (country !== 'IN' || saleability !== 'FOR_SALE' || !retailPrice)
    return null
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: retailPrice.currencyCode,
  }).format(retailPrice.amount)
}

/**
 * Asks the official Google Books API, in the order in which Google answers. Its terms
 * forbid keeping an answer longer than its header allows, so we never keep one.
 */
export async function askGoogle(
  params: Record<string, string>,
  visitor: string,
): Promise<GoogleAnswer> {
  const key = process.env.GOOGLE_BOOKS_API_KEY
  if (!key || isTooFast(visitor)) return null
  try {
    // One number in the database counts for the whole website.
    if ((await changeDatabase('rpc/may_ask_google')) !== true) return null
    const query = new URLSearchParams({
      ...params,
      country: 'IN',
      printType: 'books',
    })
    const response = await fetch(
      `https://www.googleapis.com/books/v1/volumes?${query}`,
      {
        headers: { 'X-Goog-Api-Key': key }, // not in the address, which logs keep
        cache: 'no-store',
        signal: AbortSignal.timeout(6_000),
      },
    )
    if (!response.ok) {
      console.error(`Google Books answered ${response.status}`)
      return null
    }
    return answerSchema
      .parse(await response.json())
      .items.map(({ volumeInfo, saleInfo }) => ({
        title: volumeInfo.title,
        authors: volumeInfo.authors,
        year: /^\d{4}/.exec(volumeInfo.publishedDate ?? '')?.[0] ?? null,
        link: volumeInfo.infoLink.replace(/^http:/, 'https:'),
        price: priceOf(saleInfo),
      }))
  } catch (error) {
    console.error('Google Books gave no answer:', (error as Error).name)
    return null
  }
}

/** The first e-book on sale that is this book, in Google's order. */
export async function findPrice(
  book: { title: string; authors: string[] },
  visitor: string,
): Promise<GoogleAnswer> {
  const [author = ''] = book.authors
  const words = (text: string) => text.replaceAll('"', ' ')
  const found = await askGoogle(
    {
      q:
        `intitle:"${words(book.title.split(/[;:]/)[0] ?? book.title)}"` +
        (author ? ` inauthor:"${words(author)}"` : ''),
      // Not "filter=paid-ebooks": with it, Google finds nothing for India.
      maxResults: '40',
    },
    visitor,
  )
  const plain = (title: string) => sameness(title.replace(/^(the|an?) /i, ''))
  const lastName = (name: string) => sameness(name.split(' ').at(-1) ?? '')
  return (
    found &&
    found
      .filter(
        ({ title, authors, price }) =>
          price !== null &&
          plain(title) === plain(book.title) &&
          (!author ||
            authors.some((name) => lastName(name) === lastName(author))),
      )
      .slice(0, 1)
  )
}

const asked = new Map<string, number[]>()

/** Counts in the memory of this server. The number for the whole day is in the database. */
export function isTooFast(visitor: string, now = Date.now()): boolean {
  const lately = (asked.get(visitor) ?? []).filter(
    (time) => now - time < 60_000,
  )
  if (lately.length >= MOST_A_MINUTE) return true
  if (asked.size >= MOST_VISITORS) asked.clear()
  asked.set(visitor, [...lately, now])
  return false
}
