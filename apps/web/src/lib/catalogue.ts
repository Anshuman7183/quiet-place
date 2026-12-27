import {
  catalogueStatsSchema,
  genreSchema,
  searchResultSchema,
  type CatalogueStats,
  type Genre,
  type SearchResult,
} from '@quiet-place/shared'
import { z } from 'zod'
import { readDatabase } from './supabase'

export const PAGE_SIZE = 20

export type Search = {
  query: string
  language: string
  genre: string
  readable: boolean
  page: number
}

type RawParams = Record<string, string | string[] | undefined>

/** Reads the search from the page address and ignores anything odd in it. */
export function parseSearch(params: RawParams): Search {
  const one = (name: string) => {
    const value = params[name]
    return (Array.isArray(value) ? value[0] : value)?.trim() ?? ''
  }
  const page = Number(one('page'))
  return {
    query: one('q').slice(0, 100),
    language: one('language'),
    genre: one('genre'),
    readable: one('readable') === 'yes',
    page: Number.isInteger(page) && page >= 1 && page <= 500 ? page : 1,
  }
}

/** The address of the same search on another page. */
export function searchLink(search: Search, page: number): string {
  const params = new URLSearchParams({ q: search.query })
  if (search.language) params.set('language', search.language)
  if (search.genre) params.set('genre', search.genre)
  if (search.readable) params.set('readable', 'yes')
  if (page > 1) params.set('page', String(page))
  return `/catalogue?${params}`
}

export async function searchBooks(search: Search): Promise<SearchResult[]> {
  const params: Record<string, string> = {
    query: search.query,
    page: String(search.page),
  }
  if (search.language) params.in_language = search.language
  if (search.genre) params.in_genre = search.genre
  if (search.readable) params.only_readable = 'true'
  const rows = await readDatabase('rpc/search_books', params)
  return z.array(searchResultSchema).parse(rows ?? [])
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
  try {
    return names.of(code) ?? code
  } catch {
    return code
  }
}
