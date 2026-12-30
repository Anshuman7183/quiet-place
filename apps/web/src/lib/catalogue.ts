import {
  bookSchema,
  catalogueStatsSchema,
  genreSchema,
  listedBooksSchema,
  searchAnswerSchema,
  suggestedBooksSchema,
  type Book,
  type CatalogueStats,
  type Genre,
  type ListedBooks,
  type SearchAnswer,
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
  const answers = await Promise.all(
    databasePages(search).map((page) =>
      readDatabase('rpc/search_books', { ...params, page: String(page) }),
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
  return (answer?.books ?? []).slice(0, 6)
}

type Row = {
  genre?: string
  language?: string
  famous?: true
  oldest?: true // and not the most read ones
  withoutAdult?: true
}

/** Up to 100 books for a row or a shelf. Unlike a search, it counts nothing. */
export async function readTopBooks(
  { genre, language, famous, oldest, withoutAdult }: Row,
  howMany: number,
): Promise<ListedBooks> {
  const rows = await readDatabase('rpc/top_books', {
    ...(genre && { genre }),
    ...(language && { language }),
    ...(famous && { famous: 'true' }),
    ...(oldest && { oldest: 'true' }),
    ...(withoutAdult && { without_adult: 'true' }),
    how_many: String(howMany),
  })
  return listedBooksSchema.parse(rows ?? [])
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
