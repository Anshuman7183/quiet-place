import { describeSpine } from '@quiet-place/shared'
import type { Summary } from '@/lib/catalogue'
import { SUMMARY_SOURCES, languageTag } from '@/lib/names'
import { coverOf, type ListedBook } from '../book-card'
import { Cover } from '../cover'
import type { ShelfBook } from './index'

const LONGEST = 320

/** Prepares books for a shelf. This runs on the server, where the drawings are. */
export const shelfBooks = (
  books: ListedBook[],
  summaries: Map<number, Summary>,
  startsWith?: number, // the only book whose cover is needed at once
): ShelfBook[] =>
  books.map((book) => {
    const summary = summaries.get(book.id)
    return {
      id: book.id,
      title: book.title,
      authors: book.authors.join(', '),
      language: languageTag(book.language),
      spine: describeSpine(coverOf(book)),
      ...(book.id === startsWith && {
        cover: <Cover book={coverOf(book)} />,
      }),
      summary: summary ? shortened(summary.text) : null,
      summarySource: summary?.source
        ? SUMMARY_SOURCES[summary.source].short
        : null,
    }
  })

/** The first sentences of a summary, up to about four lines. */
function shortened(summary: string): string {
  if (summary.length <= LONGEST) return summary
  const start = summary.slice(0, LONGEST)
  const end = Math.max(start.lastIndexOf('. '), start.lastIndexOf('! '))
  return end > LONGEST / 3
    ? start.slice(0, end + 1)
    : `${start.slice(0, start.lastIndexOf(' '))}…`
}
