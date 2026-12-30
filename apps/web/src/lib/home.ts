import { cacheLife } from 'next/cache'
import { parseSearch } from './browse'
import {
  readGenres,
  readSummaries,
  readTopBooks,
  searchCatalogue,
} from './catalogue'
import { readBooks } from './books'
import { readWriters } from './writers'

/** The 24 books on the wall. Each has a drawing of its own. */
const WALL = [
  1342, 84, 2701, 11, 1661, 1513, 345, 7164, 2554, 5200, 2680, 1184, 1952, 98,
  37106, 1232, 36, 120, 2591, 16328, 2641, 205, 408, 35,
]
const ON_THE_SHELF = 23
const IN_A_ROW = 12

/**
 * Everything on the home page. It is asked once a day, and all visitors get the
 * same page. Null if the settings for the database are missing.
 */
export async function readHome() {
  'use cache'
  cacheLife('days')

  const everything = await searchCatalogue(parseSearch({}))
  if (!everything) return null
  const readRow = (
    filter: Parameters<typeof readTopBooks>[0],
    howMany: number,
  ) => readTopBooks({ ...filter, withoutAdult: true }, howMany)
  const row = (genre: string) => readRow({ genre }, IN_A_ROW)
  const [genres, wall, shelf, writers, asia, comics, rare, inspiring, famous] =
    await Promise.all([
      readGenres(),
      readBooks(WALL),
      readRow({}, ON_THE_SHELF),
      readWriters(),
      row('india-and-asia'),
      row('comics-and-cartoons'),
      row('rare-and-early-books'),
      row('inspiration-and-self-improvement'),
      readRow({ famous: true }, ON_THE_SHELF + IN_A_ROW),
    ])
  const onShelf = new Set(shelf.map(({ id }) => id))
  return {
    total: everything.total,
    genreCounts: everything.counts.genres ?? {},
    languages: Object.entries(everything.counts.languages ?? {}).sort(
      ([, a], [, b]) => b - a,
    ),
    genres,
    wall,
    shelf,
    summaries: await readSummaries([...onShelf]),
    writers,
    asia,
    comicsAndRare: alternate(comics, rare).slice(0, IN_A_ROW),
    inspiring,
    // The most famous ones already stand on the shelf above.
    famous: famous.filter(({ id }) => !onShelf.has(id)).slice(0, IN_A_ROW),
  }
}

/** One of these, one of those, and so on. */
const alternate = <Item>(some: Item[], others: Item[]): Item[] =>
  some.flatMap((item, index) => {
    const other = others[index]
    return other ? [item, other] : [item]
  })
