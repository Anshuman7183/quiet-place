import type { ReactNode } from 'react'
import { languageTag } from '@/lib/names'
import { BookLink } from './book-link'
import { Cover } from './cover'

/** What a card or a shelf shows of a book. */
export type ListedBook = {
  id: number
  title: string
  authors: string[]
  language: string
  primary_genre: string | null
}

export const coverOf = (book: Omit<ListedBook, 'language'>) => ({
  id: book.id,
  title: book.title,
  author: book.authors[0] ?? null,
  genre: book.primary_genre,
})

/** A cover with the title and the writer below it. */
export function BookCard(props: { book: ListedBook; note?: ReactNode }) {
  const { book } = props
  return (
    <div className="group">
      <BookLink
        id={book.id}
        cover={<Cover book={coverOf(book)} />}
        className="block [&>[data-cover]]:transition-transform [&>[data-cover]]:duration-450 [&>[data-cover]]:ease-quiet hover:[&>[data-cover]]:-translate-y-2 focus-visible:[&>[data-cover]]:-translate-y-2"
      >
        <strong
          lang={languageTag(book.language)}
          dir="auto"
          className="mt-3.5 line-clamp-3 font-read leading-tight font-medium wrap-anywhere"
        >
          {book.title}
        </strong>
      </BookLink>
      {book.authors.length > 0 && (
        <p className="mt-1 line-clamp-2 text-small text-soft">
          {book.authors.join(', ')}
        </p>
      )}
      {props.note && <p className="text-small text-soft">{props.note}</p>}
    </div>
  )
}

/** One row of cards. It scrolls sideways if it is longer than the page. */
export function BookRow({ books }: { books: ListedBook[] }) {
  return (
    <ul className="relative -mx-1 -mt-2.5 grid auto-cols-[clamp(142px,15.4vw,196px)] snap-x snap-proximity scroll-px-1 grid-flow-col gap-[clamp(16px,2vw,28px)] overflow-x-auto px-1 pt-2.5 pb-6">
      {books.map((book) => (
        <li key={book.id} className="snap-start">
          <BookCard book={book} />
        </li>
      ))}
    </ul>
  )
}
