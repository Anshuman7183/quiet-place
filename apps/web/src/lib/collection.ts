import type { ListedBooks } from '@quiet-place/shared'
import { cacheLife } from 'next/cache'
import { parseSearch } from './browse'
import {
  readGenres,
  readSummaries,
  readTopBooks,
  searchCatalogue,
  type Summary,
} from './catalogue'
import { languageSlug } from './names'

const ON_THE_SHELF = 40
const IN_A_ROW = 12

export type Collection = {
  total: number
  mostRead: ListedBooks
  summaries: Map<number, Summary>
  famous: ListedBooks
  oldest: ListedBooks
  genres: { id: string; name: string; books: number }[]
  languages: [code: string, books: number][]
}

/** What the page of a genre or a language shows. Null if it has no books. */
export async function readCollection(
  filter: { genre: string } | { language: string },
): Promise<Collection | null> {
  'use cache'
  cacheLife('days')

  const [answer, mostRead, famous, oldest, genres] = await Promise.all([
    searchCatalogue(parseSearch(filter)),
    readTopBooks(filter, ON_THE_SHELF),
    readTopBooks({ ...filter, famous: true }, IN_A_ROW),
    readTopBooks({ ...filter, oldest: true }, IN_A_ROW),
    readGenres(),
  ])
  if (!answer || answer.total === 0) return null
  const { counts } = answer
  return {
    total: answer.total,
    mostRead,
    summaries: await readSummaries(mostRead.map(({ id }) => id)),
    famous,
    oldest,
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
