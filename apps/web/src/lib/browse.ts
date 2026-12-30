const PAGE_SIZE = 20 // the database answers with 20 books at a time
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
  adult: boolean // also show books for adults
  view: 'covers' | 'shelf'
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
    adult: one('adult') === 'yes',
    view: one('view') === 'shelf' ? 'shelf' : 'covers',
    sort: Object.hasOwn(SORTS, sort) ? (sort as Search['sort']) : 'best',
    page: Number.isInteger(page) && page >= 1 && page <= LAST_PAGE ? page : 1,
  }
}

/**
 * The address of a search. With changes, the address of the changed search,
 * which starts at its first page again.
 */
export function browseLink(search: Search, changes: Partial<Search> = {}) {
  const wanted = { ...search, page: 1, ...changes }
  const params = new URLSearchParams()
  const add = (name: string, values: string[]) =>
    values.forEach((value) => params.append(name, value))
  if (wanted.query) params.set('q', wanted.query)
  add('genre', wanted.genres)
  add('language', wanted.languages)
  add('lived', wanted.lived)
  add('printed', wanted.printed)
  add('place', wanted.places)
  add('ease', wanted.ease)
  if (wanted.summary) params.set('summary', 'yes')
  if (wanted.famous) params.set('famous', 'yes')
  if (wanted.adult) params.set('adult', 'yes')
  if (wanted.view === 'shelf') params.set('view', 'shelf')
  if (wanted.sort !== 'best') params.set('sort', wanted.sort)
  if (wanted.page > 1) params.set('page', String(wanted.page))
  return params.size > 0 ? `/browse?${params}` : '/browse'
}

/** A shelf holds two pages of the database, because spines are narrow. */
export const databasePages = ({ view, page }: Search): number[] =>
  view === 'shelf' ? [page * 2 - 1, page * 2] : [page]

export const pageCount = (search: Search, total: number) => {
  const books = databasePages(search).length * PAGE_SIZE
  return Math.min(Math.ceil(total / books), LAST_PAGE)
}
