'use client'

import { useEffect, useState } from 'react'
import type { DrawnBook } from '@/lib/drawn-books'
import { findByMeaning } from '@/lib/meaning'
import { askForBooks, DrawnCard } from './my-shelf'

type State = 'looking' | 'waking' | 'gone' | DrawnBook[]

/**
 * Books that mean the same as the words of a search, below the normal results. The
 * AI service finds them. If it doesn't answer, this part leaves the page again.
 */
export function BooksThatFit(props: { words: string; shown: number[] }) {
  const { words } = props
  const shown = props.shown.join()
  const [state, setState] = useState<State>('looking')

  useEffect(() => {
    const cancel = new AbortController()
    const slow = setTimeout(() => setState('waking'), 3_000)
    findByMeaning(words, shown.split(',').map(Number), cancel.signal)
      .then((ids) => (ids.length > 0 ? askForBooks('/api/shelf', ids) : []))
      .catch(() => [])
      .then((books) => {
        clearTimeout(slow)
        if (!cancel.signal.aborted) setState(books.length > 0 ? books : 'gone')
      })
    return () => {
      clearTimeout(slow)
      cancel.abort()
    }
  }, [words, shown])

  if (state === 'gone') return null
  return (
    <section aria-labelledby="books-that-fit" className="mt-14">
      <h2 id="books-that-fit" className="font-read text-2xl font-light">
        Books that fit your description
      </h2>
      <p role="status" className="mt-2 max-w-[60ch] text-soft">
        {state === 'looking' && 'Comparing your words with the summaries…'}
        {state === 'waking' &&
          'Waking the assistant, this can take a minute. The results above are complete.'}
        {typeof state === 'object' &&
          'Found by comparing what your words mean with the summaries. Not every book will fit.'}
      </p>
      {typeof state === 'object' && (
        <ul className="mt-5 grid grid-cols-2 gap-x-[clamp(16px,2.4vw,32px)] gap-y-9 sm:grid-cols-4 lg:grid-cols-5">
          {state.map((book) => (
            <li key={book.id}>
              <DrawnCard book={book} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
