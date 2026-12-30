import { STYLES, type Genre } from '@quiet-place/shared'
import Link from 'next/link'
import type { CSSProperties } from 'react'
import { count, shortCount } from '@/lib/names'
import styles from './genre-shelves.module.css'

const HEIGHTS = [
  88, 74, 93, 96, 70, 82, 90, 72, 64, 97, 68, 78, 73, 89, 71, 66, 80, 84, 79,
  69, 85,
]

/** The whole library on two shelves: one book for each genre. */
export function GenreShelves(props: {
  genres: Genre[]
  counts: Record<string, number>
}) {
  const filled = props.genres
    .map((genre) => ({ ...genre, books: props.counts[genre.id] ?? 0 }))
    .filter(({ books }) => books > 0)
  return (
    <div className="grid gap-8.5">
      {[0, 1].map((shelf) => (
        <ul key={shelf} className={styles.shelf}>
          {filled
            .filter((_, index) => index % 2 === shelf)
            .map(({ id, name, books }, index) => {
              const colours = STYLES[id]?.colours[0] ?? []
              return (
                <li
                  key={id}
                  className={styles.genre}
                  style={
                    {
                      '--share': Math.round(Math.sqrt(books) / 2),
                      '--part': `${HEIGHTS[(index * 2 + shelf) % HEIGHTS.length]}%`,
                      '--back': colours[0],
                      '--letters': colours[1],
                      minHeight: name.length * 9.4 + 66,
                    } as CSSProperties
                  }
                >
                  <Link
                    href={`/browse?genre=${id}`}
                    prefetch={false}
                    aria-label={`${name}, ${count(books)} books`}
                  >
                    <span className={styles.name}>{name}</span>
                    <span className={styles.count}>{shortCount(books)}</span>
                  </Link>
                </li>
              )
            })}
        </ul>
      ))}
    </div>
  )
}
