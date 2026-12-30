import type { ReactNode } from 'react'
import { languageTag } from '@/lib/names'
import { BookLink } from './book-link'
import { Bookmark } from './my-shelf/buttons'

export type CardBook = {
  id: number
  title: string
  authors: string[]
  language: string
  editions?: number // all that we have of this book, with this one
}

/** One row of cards. It scrolls sideways if it is longer than the page. */
export const ROW =
  'relative -mx-1 -mt-2.5 grid auto-cols-[clamp(142px,15.4vw,196px)] snap-x snap-proximity scroll-px-1 grid-flow-col gap-[clamp(16px,2vw,28px)] overflow-x-auto px-1 pt-2.5 pb-6'

/**
 * A cover with the title and the writer below it. It gets the cover from outside, so
 * it works in the browser too, without the code that draws covers.
 */
export function Card(props: {
  book: CardBook
  cover: ReactNode
  note?: ReactNode
}) {
  const { book } = props
  return (
    <div className="group relative">
      <BookLink
        id={book.id}
        cover={props.cover}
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
      <Bookmark id={book.id} title={book.title} />
      {book.authors.length > 0 && (
        <p className="mt-1 line-clamp-2 text-small text-soft">
          {book.authors.join(', ')}
        </p>
      )}
      {(book.editions ?? 1) > 1 && (
        <p className="text-small text-soft">{book.editions} editions</p>
      )}
      {props.note && <p className="text-small text-soft">{props.note}</p>}
    </div>
  )
}
