'use client'

import { useEffect, useState } from 'react'
import type { DrawnBook } from '@/lib/drawn-books'
import { begunBooks, usePlaces } from '@/lib/reading'
import { ROW } from '../card'
import { askForBooks, DrawnCard } from '../my-shelf'
import { Part } from '../part'
import { ReadButton } from './read-button'

const LAST_READ = 12

/** The books somebody has begun in this browser. Without any, it is not on the page. */
export function ContinueReading() {
  const wanted = begunBooks(usePlaces()).slice(0, LAST_READ).join()
  const [books, setBooks] = useState<DrawnBook[]>([])

  useEffect(() => {
    if (!wanted) return
    let isOld = false
    askForBooks('/api/shelf', wanted.split(',').map(Number))
      .catch(() => [])
      .then((found) => {
        if (!isOld) setBooks(found)
      })
    return () => {
      isOld = true
    }
  }, [wanted])

  const shown = wanted
    .split(',')
    .flatMap((id) => books.find((book) => String(book.id) === id) ?? [])
  if (shown.length === 0) return null
  return (
    <Part
      title="Continue reading"
      text="Your place in each book stays on this device."
    >
      <ul className={ROW}>
        {shown.map((book) => (
          <li key={book.id} className="snap-start">
            <DrawnCard book={book} />
            <p className="mt-3">
              <ReadButton id={book.id} title={book.title} />
            </p>
          </li>
        ))}
      </ul>
    </Part>
  )
}
