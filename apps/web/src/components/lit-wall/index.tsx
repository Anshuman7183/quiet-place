import type { ReactNode } from 'react'
import { coverOf, type ListedBook } from '../book-card'
import { BookLink } from '../book-link'
import { Cover } from '../cover'
import styles from './lit-wall.module.css'
import { MovingLight } from './moving-light'

/**
 * Three shelves of covers behind some words. A window lights them in the day,
 * and a lamp in the evening and at night. A mouse can open the books, but for the
 * keyboard and for screen readers the wall is only decoration: the same books are
 * further down on the page.
 */
export function LitWall(props: { books: ListedBook[]; children: ReactNode }) {
  const long = Math.ceil(props.books.length / 3)
  return (
    <section className={styles.room}>
      <div className={styles.wall} aria-hidden>
        {[0, 1, 2].map((shelf) => (
          <div key={shelf} className={styles.shelf}>
            {props.books.slice(shelf * long, (shelf + 1) * long).map((book) => (
              <BookLink
                key={book.id}
                id={book.id}
                tabIndex={-1}
                cover={<Cover book={coverOf(book)} />}
              />
            ))}
          </div>
        ))}
      </div>
      <MovingLight />
      <div className={styles.shade} />
      <div className={styles.words}>
        <div>{props.children}</div>
      </div>
    </section>
  )
}
