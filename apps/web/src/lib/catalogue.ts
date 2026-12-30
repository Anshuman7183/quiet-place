import {
  bookPageSchema,
  bookSchema,
  catalogueStatsSchema,
  genreSchema,
  searchAnswerSchema,
  suggestedBooksSchema,
  type Book,
  type BookPage,
  type CatalogueStats,
  type Genre,
  type SearchAnswer,
  type SearchResult,
  type SuggestedBook,
} from '@quiet-place/shared'
import { cacheLife } from 'next/cache'
import { z } from 'zod'
import { databasePages, parseSearch, type Search } from './browse'
import { readDatabase } from './supabase'

/** Null if the settings for the database are missing. */
export async function searchCatalogue(
  search: Search,
): Promise<SearchAnswer | null> {
  const params: Record<string, string> = {
    query: search.query,
    // Without words nothing matches better than anything else.
    sort: search.sort === 'best' && !search.query ? 'most-read' : search.sort,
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
  if (search.adult) params.adult = 'true'
  const answers = await Promise.all(
    databasePages(search).map((page) =>
      readDatabase('rpc/search_catalogue', { ...params, page: String(page) }),
    ),
  )
  if (answers.includes(null)) return null
  const [first, ...more] = answers.map((part) => searchAnswerSchema.parse(part))
  if (!first) return null
  return { ...first, books: [first, ...more].flatMap((part) => part.books) }
}

/**
 * Books for words that are still being typed, so the last one may be unfinished.
 * Only if no title and no writer begins that way, the search looks at subjects
 * and similar spellings.
 */
export async function suggestBooks(words: string): Promise<SuggestedBook[]> {
  const rows = await readDatabase('rpc/suggest_books', { query: words })
  const books = suggestedBooksSchema.parse(rows ?? [])
  if (books.length > 0) return books
  const answer = await searchCatalogue(parseSearch({ q: words }))
  return (answer?.books ?? []).filter((book) => !book.is_adult).slice(0, 6)
}

/** The most read books with these filters, for a row or a shelf. */
export async function readMostRead(
  filters: Partial<Search>,
  pages = 1,
): Promise<SearchResult[]> {
  const search = { ...parseSearch({}), ...filters, sort: 'most-read' as const }
  const answers = await Promise.all(
    Array.from({ length: pages }, (_, index) =>
      searchCatalogue({ ...search, page: index + 1 }),
    ),
  )
  return answers.flatMap((answer) => answer?.books ?? [])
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
  'use cache'
  cacheLife('days')
  const rows = await readDatabase('genres', {
    select: 'id,name',
    order: 'name',
  })
  return z.array(genreSchema).parse(rows ?? [])
}

const summariesSchema = z.array(
  bookSchema.pick({ id: true, summary: true, summary_source: true }),
)
export type Summary = { text: string; source: Book['summary_source'] }

/** The summaries of these books, by id. Not every book has one. */
export async function readSummaries(
  ids: number[],
): Promise<Map<number, Summary>> {
  if (ids.length === 0) return new Map()
  const rows = await readDatabase('books', {
    select: 'id,summary,summary_source',
    id: `in.(${ids.join(',')})`,
  })
  return new Map(
    summariesSchema
      .parse(rows ?? [])
      .flatMap(({ id, summary, summary_source }) =>
        summary
          ? [[id, { text: summary, source: summary_source }] as const]
          : [],
      ),
  )
}
