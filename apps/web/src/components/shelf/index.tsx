'use client'

import type { Spine } from '@quiet-place/shared'
import Link from 'next/link'
import {
  ViewTransition,
  useEffect,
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
import { LateCover, LateCovers } from '../cover/late-covers'
import styles from './shelf.module.css'

export type ShelfBook = {
  id: number
  title: string
  authors: string
  language?: string // for screen readers
  spine: Spine
  cover?: ReactNode // only for the book that is out from the start
  summary: string | null
  summarySource: string | null // who wrote it
}

/** The book that is out, and the later ones that make room for it. */
type Out = {
  id?: number
  moved: number[]
  room?: number // how far those move, in pixels
  slide?: number // how far the book itself moves to the left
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
  const [out, setOut] = useState<Out>({ id: startsWith, moved: idsAfter() })
  const [isOpening, setIsOpening] = useState(false)
  const book = books.find(({ id }) => id === out.id)

  // Another width gives other shelves, so a book that is out goes back.
  useEffect(() => {
    if (!hasRows) return
    let width = innerWidth
    const listen = () => {
      if (innerWidth === width) return
      width = innerWidth
      setOut({ moved: [] })
    }
    addEventListener('resize', listen)
    return () => removeEventListener('resize', listen)
  }, [hasRows])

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
    if (hasRows && place) {
      const { later, room, slide } = makeRoom(place)
      setOut({ id, moved: idsAfter(id).slice(0, later), room, slide })
      return
    }
    setOut({ id, moved: idsAfter(id) })
    scrollIntoMiddle(place)
  }

  return (
    <LateCovers ids={books.filter(({ cover }) => !cover).map(({ id }) => id)}>
      <div
        className={styles.shelf}
        style={
          book &&
          ({
            '--room':
              out.room === undefined
                ? `calc(var(--high) * ${(book.spine.height / 150).toFixed(3)} - ${book.spine.thickness / 2 - 20}px)`
                : `${out.room}px`,
            '--slide': `${out.slide ?? 0}px`,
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
                  className={styles.link}
                  aria-describedby={hint}
                  aria-current={isOut || undefined}
                  onClick={(event) => takeOrOpen(event, id)}
                >
                  <span className="sr-only">
                    {authors ? `${title}, ${authors}` : title}
                  </span>
                  <span className={styles.body} aria-hidden>
                    <span className={styles.back}>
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
                          {cover ?? (
                            <LateCover id={id} colour={spine.colours[0]} />
                          )}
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
                  {book.authors && `${book.authors.replace(/\.$/, '')}. `}
                  {book.summary}
                </p>
                {book.summarySource && (
                  <p className="mt-1 text-small text-soft">
                    {book.summarySource}
                  </p>
                )}
              </div>
              <Link href={`/book/${book.id}`} className="button button-full">
                Open the book
              </Link>
            </>
          )}
        </div>
      </div>
    </LateCovers>
  )
}

/**
 * The shelves are full, so there is often no room for a cover. The later books
 * move only as far as the shelf goes, and the cover stands in front of them. At
 * the end of a shelf the book itself comes a little to the left.
 */
function makeRoom(place: HTMLElement) {
  const list = place.parentElement as HTMLElement
  const bottom = (book: HTMLElement) =>
    Math.round(book.offsetTop + book.offsetHeight)
  const end = (book: HTMLElement) => book.offsetLeft + book.offsetWidth
  const shelf = ([...list.children] as HTMLElement[]).filter(
    (book) => bottom(book) === bottom(place),
  )
  const cover = (place.offsetHeight * 2) / 3
  const wanted = cover - place.offsetWidth / 2 + 20
  const last = shelf.at(-1) ?? place
  return {
    later: shelf.length - 1 - shelf.indexOf(place),
    room: Math.max(0, Math.min(wanted, list.clientWidth - end(last))),
    slide: Math.max(0, end(place) + wanted - list.clientWidth),
  }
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
