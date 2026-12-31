'use client'

import Link from 'next/link'
import { useEffect, useState, type ReactNode } from 'react'
import { readShelf, useShelf, writeShelf } from '@/lib/my-shelf'
import { Card, type CardBook } from '../card'
import { DrawnCover } from '../cover/drawn-cover'
import type { DrawnBook } from '@/lib/drawn-books'

const AT_ONCE = 100 // the most that one question may ask for

/** The books come from our own server. It gets only their ids and keeps nothing. */
export async function askForBooks(
  address: string,
  ids: number[],
): Promise<DrawnBook[]> {
  const answer = await fetch(address, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ids }),
  })
  if (!answer.ok) throw new Error(`The server answered ${answer.status}`)
  return answer.json() as Promise<DrawnBook[]>
}

export function MyShelf() {
  const ids = useShelf()
  const [books, setBooks] = useState<Map<number, DrawnBook>>(new Map())
  const [hasFailed, setHasFailed] = useState(false)
  const missing = (ids ?? []).filter((id) => !books.has(id)).slice(0, AT_ONCE)
  const wanted = missing.join()

  useEffect(() => {
    if (!wanted || hasFailed) return
    let isOld = false
    const asked = wanted.split(',').map(Number)
    askForBooks('/api/shelf', asked)
      .then((found) => {
        if (isOld) return
        setBooks(
          (had) => new Map([...had, ...found.map((b) => [b.id, b] as const)]),
        )
        // A book that has left the library leaves the shelf too, without a word.
        const here = new Set(found.map(({ id }) => id))
        const gone = asked.filter((id) => !here.has(id))
        if (gone.length > 0)
          writeShelf((readShelf() ?? []).filter((id) => !gone.includes(id)))
      })
      .catch(() => {
        if (!isOld) setHasFailed(true)
      })
    return () => {
      isOld = true
    }
  }, [wanted, hasFailed])

  if (ids === null)
    return (
      <Words text="Your browser doesn’t let this site save anything, so there is no shelf here. Everything else works.">
        <BrowseLink />
      </Words>
    )
  if (ids.length === 0)
    return (
      <Words text="Your shelf is empty. Press the bookmark on a book to put it here.">
        <BrowseLink />
        <a href="/surprise" className="button">
          Surprise me
        </a>
      </Words>
    )
  if (hasFailed)
    return (
      <Words text="We can’t reach the books right now. Your shelf is safe, and it is usually back within a minute.">
        <button
          type="button"
          onClick={() => setHasFailed(false)}
          className="button button-full"
        >
          Try again
        </button>
      </Words>
    )
  return (
    <ul className="mt-9 grid grid-cols-2 gap-x-[clamp(16px,2.4vw,32px)] gap-y-9 sm:grid-cols-4 lg:grid-cols-5">
      {ids.map((id) => {
        const book = books.get(id)
        return (
          <li key={id}>{book ? <DrawnCard book={book} /> : <Arriving />}</li>
        )
      })}
    </ul>
  )
}

export const DrawnCard = ({ book }: { book: DrawnBook }) => (
  <Card
    book={book satisfies CardBook}
    note={book.note}
    cover={<DrawnCover cover={book.cover} />}
  />
)

export const Arriving = () => (
  <div aria-hidden className="pb-16">
    <div className="aspect-2/3 rounded-[2px_5px_5px_2px] bg-mist" />
  </div>
)

const BrowseLink = () => (
  <Link href="/browse" className="button button-full">
    Browse all books
  </Link>
)

const Words = (props: { text: string; children: ReactNode }) => (
  <>
    <p className="mt-9 max-w-[50ch] text-lead">{props.text}</p>
    <p className="mt-6 flex flex-wrap gap-3">{props.children}</p>
  </>
)
