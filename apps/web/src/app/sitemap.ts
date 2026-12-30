import type { MetadataRoute } from 'next'
import { cacheLife } from 'next/cache'
import { parseSearch } from '@/lib/browse'
import { readGenres, searchCatalogue } from '@/lib/catalogue'
import { readFamousIds } from '@/lib/famous'
import { languageSlug } from '@/lib/names'
import { siteAddress } from '@/lib/site-address'

/** Every page that robots.ts opens. They find the authors through these pages. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  'use cache'
  cacheLife('weeks')
  const [famous, genres, everything] = await Promise.all([
    readFamousIds(),
    readGenres(),
    searchCatalogue(parseSearch({})),
  ])
  const languages = Object.keys(everything?.counts.languages ?? {})
  return [
    ...['', '/browse', '/time', '/free-comics'],
    ...genres.map(({ id }) => `/genre/${id}`),
    ...languages.map((code) => `/language/${languageSlug(code)}`),
    ...famous.map((id) => `/book/${id}`),
  ].map((path) => ({ url: siteAddress() + path }))
}
