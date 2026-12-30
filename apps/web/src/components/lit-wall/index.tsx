import type { CoverBook } from '@quiet-place/shared'
import type { ReactNode } from 'react'
import { Cover } from '../cover'
import styles from './lit-wall.module.css'
import { MovingLight } from './moving-light'

/**
 * Three shelves of covers behind some words. A window lights them in the day,
 * and a lamp in the evening and at night. The wall is only decoration.
 */
export function LitWall(props: { books: CoverBook[]; children: ReactNode }) {
  const long = Math.ceil(props.books.length / 3)
  return (
    <section className={styles.room}>
      <div className={styles.wall} aria-hidden>
        {[0, 1, 2].map((shelf) => (
          <div key={shelf} className={styles.shelf}>
            {props.books.slice(shelf * long, (shelf + 1) * long).map((book) => (
              <Cover key={book.id} book={book} />
            ))}
          </div>
        ))}
      </div>
      <MovingLight />
      <div className={styles.shade} />
      <div className={styles.words}>{props.children}</div>
    </section>
  )
}
