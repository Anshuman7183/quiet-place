'use client'

import type { Spine } from '@quiet-place/shared'
import Link from 'next/link'
import {
  ViewTransition,
  useId,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react'
import { OPENED } from '../book-link'
import { rememberCover } from '../book-link/opened-cover'
import { FONT_CLASSES } from '../cover/fonts'
import styles from './shelf.module.css'

export type ShelfBook = {
  id: number
  title: string
  authors: string
  language?: string // for screen readers
  spine: Spine
  cover: ReactNode // drawn only when the book is taken out
  summary: string | null
  summarySource: string | null // who wrote it
}

type Props = {
  books: ShelfBook[]
  startsWith?: number // this book is already out
  hasRows?: boolean // several shelves, instead of one that scrolls sideways
}

/**
 * Books with only their backs showing. The first tap takes a book out and turns
 * it, and the second one opens it. Each book is a normal link, so it also works
 * with a keyboard, in a new tab, and without any script.
 */
export function BooksOnShelf({ books, startsWith, hasRows = false }: Props) {
  const hint = useId()
  const [out, setOut] = useState({ id: startsWith, moved: idsAfter() })
  const [isOpening, setIsOpening] = useState(false)
  const book = books.find(({ id }) => id === out.id)

  // In one long row all later books make room.
  function idsAfter(id = startsWith) {
    return books
      .slice(books.findIndex((other) => other.id === id) + 1)
      .map((other) => other.id)
  }

  function takeOrOpen(event: MouseEvent<HTMLAnchorElement>, id: number) {
    const isNewTab = event.ctrlKey || event.metaKey || event.shiftKey
    if (isNewTab) return
    const link = event.currentTarget
    if (out.id === id) {
      rememberCover(link)
      setIsOpening(true)
      return
    }
    event.preventDefault()
    const place = link.closest('li')
    const isOnSameShelf = (index: number) =>
      (place?.parentElement?.children[index] as HTMLElement | undefined)
        ?.dataset.shelf === place?.dataset.shelf
    if (hasRows) markShelves(place?.parentElement)
    setOut({
      id,
      moved: idsAfter(id).filter((later) =>
        isOnSameShelf(books.findIndex((other) => other.id === later)),
      ),
    })
    if (!hasRows) scrollIntoMiddle(place)
  }

  return (
    <div
      className={styles.shelf}
      style={
        book &&
        ({
          '--room': `calc(var(--high) * ${(book.spine.height / 150).toFixed(3)} - ${book.spine.thickness / 2 - 20}px)`,
        } as CSSProperties)
      }
    >
      <p id={hint} hidden>
        Press once to take the book off the shelf, and again to open it.
      </p>
      <ul className={hasRows ? styles.rows : styles.row} onKeyDown={walk}>
        {books.map(({ id, title, authors, language, spine, cover }) => {
          const isOut = out.id === id
          return (
            <li
              key={id}
              className={`${styles.book} ${isOut ? styles.out : ''} ${out.moved.includes(id) ? styles.moved : ''}`}
              style={
                {
                  '--part': spine.height / 100,
                  '--thick': `${spine.thickness}px`,
                  '--back': spine.colours[0],
                  '--letters': spine.colours[1],
                  '--band': spine.colours[2],
                } as CSSProperties
              }
            >
              <Link
                href={`/book/${id}`}
                prefetch={false}
                className={styles.link}
                aria-label={authors ? `${title}, ${authors}` : title}
                aria-describedby={hint}
                aria-current={isOut || undefined}
                onClick={(event) => takeOrOpen(event, id)}
              >
                <span className={styles.body}>
                  <span className={styles.back} aria-hidden>
                    <span
                      lang={language}
                      className={`${styles.title} ${FONT_CLASSES[spine.font]}`}
                      style={{
                        fontSize: `calc(var(--high) * ${spine.title.size / 100})`,
                        lineHeight: spine.title.lineHeight,
                      }}
                    >
                      {spine.title.lines.map((line, index) => (
                        <span key={index} className={styles.line}>
                          {line}
                        </span>
                      ))}
                    </span>
                    <span className={styles.dot} />
                  </span>
                  {isOut && (
                    <ViewTransition
                      name={isOpening ? OPENED : undefined}
                      share="grow"
                      default="none"
                    >
                      <span data-cover className={styles.front}>
                        {cover}
                      </span>
                    </ViewTransition>
                  )}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
      <div
        aria-live="polite"
        className={`${styles.words} ${hasRows ? styles.isLow : ''}`}
        hidden={!book}
      >
        {book && (
          <>
            <div className="flex-[1_1_300px]">
              <strong
                lang={book.language}
                className="block font-read text-2xl leading-tight font-normal"
              >
                {book.title}
              </strong>
              <p className="mt-1 line-clamp-4 max-w-[62ch] text-soft">
                {book.authors && `${book.authors}. `}
                {book.summary}
              </p>
              {book.summarySource && (
                <p className="mt-1 text-small text-soft">
                  {book.summarySource}
                </p>
              )}
            </div>
            <Link
              href={`/book/${book.id}`}
              prefetch={false}
              className="button button-full"
            >
              Open the book
            </Link>
          </>
        )}
      </div>
    </div>
  )
}

/** Writes on each book which shelf it stands on. */
function markShelves(list?: Element | null) {
  for (const place of (list?.children ?? []) as HTMLCollectionOf<HTMLElement>)
    place.dataset.shelf = String(
      Math.round(place.offsetTop + place.offsetHeight),
    )
}

function scrollIntoMiddle(place: HTMLElement | null) {
  const row = place?.parentElement
  if (!place || !row) return
  const cover = (place.offsetHeight * 2) / 3
  row.scrollTo({
    left: place.offsetLeft - (row.clientWidth - cover) / 2,
    behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'auto'
      : 'smooth',
  })
}

/** The arrow keys go from book to book. */
function walk(event: KeyboardEvent<HTMLUListElement>) {
  const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
  if (!step) return
  const links = [...event.currentTarget.querySelectorAll('a')]
  const next = links[links.indexOf(event.target as HTMLAnchorElement) + step]
  if (!next) return
  event.preventDefault()
  next.focus()
}
