import { chooseLook } from '@quiet-place/shared'
import type { ReactNode } from 'react'
import { Card, ROW, type CardBook } from './card'
import { Cover } from './cover'
import { LateCover, LateCovers } from './cover/late-covers'

/** What a card or a shelf shows of a book. */
export type ListedBook = CardBook & { primary_genre: string | null }

export const coverOf = (book: Omit<ListedBook, 'language'>) => ({
  id: book.id,
  title: book.title,
  author: book.authors[0] ?? null,
  genre: book.primary_genre,
})

const colourOf = (book: ListedBook) =>
  chooseLook({ id: book.id, genre: book.primary_genre }).colours[0]

/** The card of a book, drawn on the server. */
export const BookCard = (props: {
  book: ListedBook
  note?: ReactNode
  isLate?: boolean // the drawing comes later, see LateCovers
}) => (
  <Card
    book={props.book}
    note={props.note}
    cover={
      props.isLate ? (
        <LateCover id={props.book.id} colour={colourOf(props.book)} />
      ) : (
        <Cover book={coverOf(props.book)} />
      )
    }
  />
)

/** One row of cards in the lower part of a page. */
export function BookRow({ books }: { books: ListedBook[] }) {
  return (
    <LateCovers ids={books.map(({ id }) => id)}>
      <ul className={ROW}>
        {books.map((book) => (
          <li key={book.id} className="snap-start">
            <BookCard book={book} isLate />
          </li>
        ))}
      </ul>
    </LateCovers>
  )
}
