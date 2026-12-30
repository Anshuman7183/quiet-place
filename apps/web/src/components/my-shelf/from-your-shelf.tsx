'use client'

import { useEffect, useState } from 'react'
import type { DrawnBook } from '@/lib/drawn-books'
import { useShelf } from '@/lib/my-shelf'
import { ROW } from '../card'
import { Part } from '../part'
import { Arriving, askForBooks, DrawnCard } from './index'

const LAST_SAVED = 12

/** Books like the saved ones. Without a shelf, this part is not on the page. */
export function FromYourShelf() {
  const ids = useShelf() ?? []
  const wanted = ids.slice(0, LAST_SAVED).join()
  const [found, setFound] = useState<{ for: string; books: DrawnBook[] }>()

  useEffect(() => {
    if (!wanted) return
    let isOld = false
    askForBooks('/api/shelf/similar', wanted.split(',').map(Number))
      .catch(() => [])
      .then((books) => {
        if (!isOld) setFound({ for: wanted, books })
      })
    return () => {
      isOld = true
    }
  }, [wanted])

  if (!wanted || found?.books.length === 0) return null
  return (
    <Part
      title="From your shelf"
      text="Books like the ones you saved. Your shelf stays on this device."
      links={[['/shelf', 'See my shelf']]}
      className="bg-mist"
    >
      <ul className={ROW}>
        {found
          ? found.books.map((book) => (
              <li key={book.id} className="snap-start">
                <DrawnCard book={book} />
              </li>
            ))
          : [0, 1, 2, 3, 4, 5].map((place) => (
              <li key={place}>
                <Arriving />
              </li>
            ))}
      </ul>
    </Part>
  )
}
