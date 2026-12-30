import {
  bookPageSchema,
  catalogueStatsSchema,
  genreSchema,
  searchAnswerSchema,
  type BookPage,
  type CatalogueStats,
  type Genre,
  type SearchAnswer,
} from '@quiet-place/shared'
import { z } from 'zod'
import { readDatabase } from './supabase'

export const PAGE_SIZE = 20
const LAST_PAGE = 500

// The options of each filter, with the names that the database knows them by.
export const LIVED = {
  'before-500': 'Before 500',
  '500-1500': '500 to 1500',
  '1500-1700': '1500s and 1600s',
  '1700s': '1700s',
  '1800s': '1800s',
  '1900s': '1900s',
}
export const PRINTED = {
  'before-1600': 'Before 1600',
  '1600s': '1600s',
  '1700s': '1700s',
  '1800-1850': '1800 to 1849',
  '1850-1900': '1850 to 1899',
  'after-1900': '1900 and later',
}
export const PLACES = {
  'quiet-place': 'Quiet Place',
  gutenberg: 'Project Gutenberg',
  archive: 'Internet Archive',
}
export const EASE = { easy: 'Easy', medium: 'Medium', hard: 'Hard' }
export const SORTS = {
  best: 'Best match',
  'most-read': 'Most read',
  title: 'Title',
  author: 'Author',
  oldest: 'Oldest writer',
  newest: 'Newest writer',
}

export type Search = {
  query: string
  genres: string[]
  languages: string[]
  lived: string[]
  printed: string[]
  places: string[]
  ease: string[]
  summary: boolean
  famous: boolean
  sort: keyof typeof SORTS
  page: number
}

type RawParams = Record<string, string | string[] | undefined>

/** Reads the search from the page address and ignores anything odd in it. */
export function parseSearch(params: RawParams): Search {
  const all = (name: string) => [params[name] ?? []].flat()
  const one = (name: string) => all(name)[0]?.trim() ?? ''
  // Genres and language codes are short names. Anything else is not an option.
  const names = (name: string) =>
    [...new Set(all(name))].filter((value) => /^[a-z0-9-]{2,40}$/.test(value))
  const known = (name: string, options: object) =>
    names(name).filter((value) => Object.hasOwn(options, value))

  const page = Number(one('page'))
  const sort = one('sort')
  return {
    query: one('q').slice(0, 100),
    genres: names('genre'),
    languages: names('language'),
    lived: known('lived', LIVED),
    printed: known('printed', PRINTED),
    // "readable=yes" is in links from before there were three places.
    places:
      one('readable') === 'yes' ? ['quiet-place'] : known('place', PLACES),
    ease: known('ease', EASE),
    summary: one('summary') === 'yes',
    famous: one('famous') === 'yes',
    sort: Object.hasOwn(SORTS, sort) ? (sort as Search['sort']) : 'best',
    page: Number.isInteger(page) && page >= 1 && page <= LAST_PAGE ? page : 1,
  }
}

/** The address of the same search on another page. */
export function searchLink(search: Search, page: number): string {
  const params = new URLSearchParams()
  const add = (name: string, values: string[]) =>
    values.forEach((value) => params.append(name, value))
  if (search.query) params.set('q', search.query)
  add('genre', search.genres)
  add('language', search.languages)
  add('lived', search.lived)
  add('printed', search.printed)
  add('place', search.places)
  add('ease', search.ease)
  if (search.summary) params.set('summary', 'yes')
  if (search.famous) params.set('famous', 'yes')
  if (search.sort !== 'best') params.set('sort', search.sort)
  if (page > 1) params.set('page', String(page))
  return `/catalogue?${params}`
}

export const hasNextPage = (search: Search, total: number) =>
  search.page < LAST_PAGE && search.page * PAGE_SIZE < total

/** Null if the settings for the database are missing. */
export async function searchCatalogue(
  search: Search,
): Promise<SearchAnswer | null> {
  const params: Record<string, string> = {
    query: search.query,
    sort: search.sort,
    page: String(search.page),
  }
  const lists = {
    genres: search.genres,
    languages: search.languages,
    lived: search.lived,
    printed: search.printed,
    places: search.places,
    ease: search.ease,
  }
  for (const [name, values] of Object.entries(lists)) {
    if (values.length > 0) params[name] = `{${values.join(',')}}`
  }
  if (search.summary) params.with_summary = 'true'
  if (search.famous) params.famous = 'true'
  const answer = await readDatabase('rpc/search_catalogue', params)
  return answer === null ? null : searchAnswerSchema.parse(answer)
}

/** One book with everything its page shows. Null if there is no such book. */
export async function readBook(id: string): Promise<BookPage | null> {
  // The largest number that fits in the id column.
  if (!/^[1-9]\d{0,9}$/.test(id) || Number(id) > 2_147_483_647) return null
  const book = await readDatabase('rpc/read_book', { wanted: id })
  return book === null ? null : bookPageSchema.parse(book)
}

/** Null until the pipeline has filled the catalogue. */
export async function readStats(): Promise<CatalogueStats | null> {
  const rows = await readDatabase('catalogue_stats', {
    select: 'counts,updated_at',
  })
  return z.array(catalogueStatsSchema).parse(rows ?? [])[0] ?? null
}

export async function readGenres(): Promise<Genre[]> {
  const rows = await readDatabase('genres', {
    select: 'id,name',
    order: 'name',
  })
  return z.array(genreSchema).parse(rows ?? [])
}

const names = new Intl.DisplayNames('en', {
  type: 'language',
  fallback: 'code',
})

/** "fr" becomes "French". Codes nobody knows stay as they are. */
export function languageName(code: string): string {
  if (code === 'pra') return 'Prakrit' // missing in the list of Intl
  try {
    return names.of(code) ?? code
  } catch {
    return code
  }
}

/** The code that browsers and screen readers know: "chu" becomes "cu". */
export function languageTag(code: string): string | undefined {
  try {
    return Intl.getCanonicalLocales(code)[0]
  } catch {
    return undefined
  }
}

/** Where a book can be read, for its link. */
export function readingPlace(book: {
  id: number // Gutenberg's own number, for books from there
  scan_id: string | null
}): { name: string; address: string } {
  return book.scan_id
    ? {
        name: PLACES.archive,
        address: `https://archive.org/details/${encodeURIComponent(book.scan_id)}`,
      }
    : {
        name: PLACES.gutenberg,
        address: `https://www.gutenberg.org/ebooks/${book.id}`,
      }
}

/** "1775 to 1817", "born 1775", "died 1817" or "347 BC". Empty if unknown. */
export function lifeYears(birth: number | null, death: number | null): string {
  const year = (value: number) => (value < 0 ? `${-value} BC` : String(value))
  if (birth !== null && death !== null)
    return `${year(birth)} to ${year(death)}`
  if (birth !== null) return `born ${year(birth)}`
  if (death !== null) return `died ${year(death)}`
  return ''
}
