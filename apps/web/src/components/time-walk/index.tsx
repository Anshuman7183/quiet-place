'use client'

import type { Cover } from '@quiet-place/shared'
import { useEffect, useRef, useState } from 'react'
import { yearText } from '@/lib/names'
import { LINE, ageIn, placeOf, rowsOf, wasAlive, yearAt } from '@/lib/time'
import type { Writer } from '@/lib/writers'
import { BookLink } from '../book-link'
import { DrawnCover } from '../cover/drawn-cover'
import styles from './time-walk.module.css'

const FIRST_YEAR = 1890
const MARKS = [-400, 400, 1300, 1600, 1800, 1850, 1900]
const TOP = 8 // of the first line
const ROOM = 112 // for all lines, one below the other

/** Every line is the life of a writer. The slider chooses a year. */
export function TimeWalk({ writers }: { writers: Writer[] }) {
  const [place, setPlace] = useState(() => Math.round(placeOf(FIRST_YEAR)))
  const { covers, section } = useCovers()
  const year = yearAt(place)
  const alive = writers.filter((writer) => wasAlive(writer, year))

  const rows = rowsOf(writers)
  const step = ROOM / (Math.max(...rows, 0) + 1)
  return (
    <div ref={section}>
      <output
        htmlFor="year"
        className="my-1 mb-4 -ml-[0.04em] block font-read text-[clamp(84px,17vw,230px)] leading-[0.95] font-light tracking-[-0.06em] tabular-nums"
      >
        {yearText(year)}
      </output>
      <div className={styles.lives}>
        <svg viewBox={`0 0 ${LINE} 150`} preserveAspectRatio="none" aria-hidden>
          {writers.map((writer, index) => (
            <line
              key={writer.id}
              x1={placeOf(writer.birth).toFixed(1)}
              x2={placeOf(writer.death).toFixed(1)}
              y1={(TOP + (rows[index] ?? 0) * step).toFixed(1)}
              y2={(TOP + (rows[index] ?? 0) * step).toFixed(1)}
              vectorEffect="non-scaling-stroke"
              className={`${styles.life} ${wasAlive(writer, year) ? styles.alive : ''}`}
            />
          ))}
        </svg>
        <input
          type="range"
          id="year"
          min={0}
          max={LINE}
          value={place}
          onChange={(event) => setPlace(Number(event.target.value))}
          className={styles.slider}
          aria-label="Year"
          aria-valuetext={`${yearText(year)}, ${alive.length} writers alive`}
        />
      </div>
      <div
        aria-hidden
        className="relative h-7.5 border-t border-white/25 text-small text-soft"
      >
        {MARKS.map((mark, index) => (
          <span
            key={mark}
            style={{ left: `${(placeOf(mark) / LINE) * 100}%` }}
            className={`absolute top-1.5 -translate-x-1/2 whitespace-nowrap ${index % 2 ? 'max-[800px]:hidden' : ''}`}
          >
            {mark === 400 ? 'AD 400' : yearText(mark)}
          </span>
        ))}
      </div>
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
                  {ageIn(writer, year) === 0
                    ? 'Born this year'
                    : `Turned ${ageIn(writer, year)}`}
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
