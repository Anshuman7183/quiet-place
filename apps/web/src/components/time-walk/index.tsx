'use client'

import type { Cover } from '@quiet-place/shared'
import { useEffect, useRef, useState } from 'react'
import { ageIn, placeOf, turned, wasAlive, yearAt } from '@/lib/time'
import type { Writer } from '@/lib/writers'
import { BookLink } from '../book-link'
import { DrawnCover } from '../cover/drawn-cover'
import { YearLine } from './year-line'
import styles from './time-walk.module.css'

const STARTS_AT = 1890

/** Every line is the life of a writer. The slider chooses a year. */
export function TimeWalk({ writers }: { writers: Writer[] }) {
  const [place, setPlace] = useState(() => Math.round(placeOf(STARTS_AT)))
  const { covers, section } = useCovers()
  const year = yearAt(place)
  const alive = writers.filter((writer) => wasAlive(writer, year))

  return (
    <div ref={section}>
      <YearLine
        writers={writers}
        place={place}
        onChange={setPlace}
        alive={alive.length}
      />
      {alive.length > 0 ? (
        <ul className="relative -mx-1 mt-3.5 grid min-h-67 auto-cols-[clamp(104px,10vw,132px)] grid-flow-col gap-5 overflow-x-auto px-1 pt-3 pb-4">
          {alive.map((writer) => {
            const cover = covers[writer.book.id]
            return (
              <li key={writer.id} className={styles.writer}>
                <BookLink
                  id={writer.book.id}
                  className="block text-small leading-snug"
                  cover={
                    cover ? (
                      <DrawnCover cover={cover} />
                    ) : (
                      <span className={`block ${styles.empty}`} />
                    )
                  }
                >
                  <strong className="mt-2.5 mb-0.5 block font-read text-[15px] leading-tight font-medium">
                    {writer.name}
                  </strong>
                  <span className="sr-only">, {writer.book.title}, </span>
                  {turned(ageIn(writer, year), writer.about)}
                </BookLink>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="mt-3.5 min-h-67 max-w-105 pt-3 font-read text-[22px] leading-snug font-light">
          None of our most read writers was alive then.
        </p>
      )}
    </div>
  )
}

/** The covers come when the reader is close, because there are up to 150. */
function useCovers() {
  const section = useRef<HTMLDivElement>(null)
  const [covers, setCovers] = useState<Record<string, Cover>>({})
  useEffect(() => {
    if (!section.current) return
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return
        watch.disconnect()
        fetch('/api/writers')
          .then((answer) => answer.json())
          .then(setCovers)
          .catch(() => {}) // the names still work without covers
      },
      { rootMargin: '900px' },
    )
    watch.observe(section.current)
    return () => watch.disconnect()
  }, [])
  return { covers, section }
}
