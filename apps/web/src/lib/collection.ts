import type { SearchResult } from '@quiet-place/shared'
import { cacheLife } from 'next/cache'
import { parseSearch, type Search } from './browse'
import {
  readGenres,
  readMostRead,
  readSummaries,
  searchCatalogue,
  type Summary,
} from './catalogue'
import { languageSlug } from './names'

const IN_A_ROW = 12

export type Collection = {
  total: number
  mostRead: SearchResult[]
  summaries: Map<number, Summary>
  famous: SearchResult[]
  oldest: SearchResult[]
  genres: { id: string; name: string; books: number }[]
  languages: [code: string, books: number][]
}

/** What the page of a genre or a language shows. Null if it has no books. */
export async function readCollection(
  filter: Pick<Search, 'genres'> | Pick<Search, 'languages'>,
): Promise<Collection | null> {
  'use cache'
  cacheLife('days')

  const search = { ...parseSearch({}), ...filter }
  const [answer, mostRead, famous, oldest, genres] = await Promise.all([
    searchCatalogue(search),
    readMostRead(filter, 2),
    readMostRead({ ...filter, famous: true }),
    searchCatalogue({ ...search, sort: 'oldest' }),
    readGenres(),
  ])
  if (!answer || answer.total === 0) return null
  const { counts } = answer
  return {
    total: answer.total,
    mostRead,
    summaries: await readSummaries(mostRead.map(({ id }) => id)),
    famous: famous.slice(0, IN_A_ROW),
    oldest: oldest?.books.slice(0, IN_A_ROW) ?? [],
    genres: genres
      .map((genre) => ({ ...genre, books: counts.genres?.[genre.id] ?? 0 }))
      .filter(({ books }) => books > 0)
      .sort((a, b) => b.books - a.books),
    languages: Object.entries(counts.languages ?? {}).sort(
      ([, a], [, b]) => b - a,
    ),
  }
}

/** The code of a language by its name in the address: "french" gives "fr". */
export async function findLanguage(slug: string): Promise<string | null> {
  'use cache'
  cacheLife('days')
  const all = await searchCatalogue(parseSearch({}))
  const codes = Object.keys(all?.counts.languages ?? {})
  return codes.find((code) => languageSlug(code) === slug) ?? null
}
