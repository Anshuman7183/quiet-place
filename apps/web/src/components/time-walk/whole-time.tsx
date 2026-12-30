'use client'

import Link from 'next/link'
import { useRef, useState } from 'react'
import type { Alive } from '@/lib/alive'
import { count, lifeYears, yearText } from '@/lib/names'
import { ageIn, placeOf, turned, yearAt } from '@/lib/time'
import type { Writer } from '@/lib/writers'
import { DrawnCover } from '../cover/drawn-cover'
import { YearLine } from './year-line'
import styles from './time-walk.module.css'

const PAUSE = 250 // ms after the last move of the slider

type Shown = Alive & { year: number; pages: number }

/** Everybody in the catalogue who was alive in the chosen year. */
export function WholeTime(props: {
  mostRead: Writer[]
  startsAt: number
  first: Alive
}) {
  const { mostRead, startsAt, first } = props
  const [place, setPlace] = useState(() => placeOf(startsAt))
  const [shown, setShown] = useState<Shown>({
    ...first,
    year: startsAt,
    pages: 1,
  })
  const [state, setState] = useState<'ready' | 'loading' | 'failed'>('ready')
  const asked = useRef<AbortController>(null)
  const year = yearAt(place)

  async function load(wanted: number, page: number) {
    asked.current?.abort() // only the last question counts
    const { signal } = (asked.current = new AbortController())
    setState('loading')
    try {
      if (page === 1) await rest(PAUSE)
      if (signal.aborted) return
      history.replaceState(null, '', `/time?year=${wanted}`)
      const address = `/api/alive?year=${wanted}&page=${page}`
      const answer = await fetch(address, { signal })
      if (!answer.ok) throw new Error(`${answer.status}`)
      const { total, writers } = (await answer.json()) as Alive
      setShown((before) => ({
        year: wanted,
        pages: page,
        total,
        writers: page === 1 ? writers : [...before.writers, ...writers],
      }))
      setState('ready')
    } catch {
      if (!signal.aborted) setState('failed')
    }
  }

  function choose(next: number) {
    setPlace(next)
    if (yearAt(next) !== year) void load(yearAt(next), 1)
  }

  const { writers, total } = shown
  return (
    <>
      <YearLine
        writers={mostRead}
        place={place}
        onChange={choose}
        alive={shown.year === year ? total : null}
      />
      <p role="status" className="mt-8 mb-6 min-h-7 text-lead">
        {state === 'failed'
          ? 'The catalogue is not answering.'
          : shown.year !== year
            ? 'Looking for the writers'
            : words(total, year)}
      </p>
      {state === 'failed' && (
        <button type="button" className="button" onClick={() => load(year, 1)}>
          Try again
        </button>
      )}
      <ul
        className={`grid grid-cols-[repeat(auto-fill,minmax(104px,1fr))] gap-x-5 gap-y-8 transition-opacity min-[801px]:grid-cols-[repeat(auto-fill,minmax(132px,1fr))] ${shown.year === year ? '' : 'opacity-40'}`}
      >
        {writers.map((writer) => (
          <li key={writer.id} className={styles.writer}>
            <Link
              href={`/author/${writer.id}`}
              className="block text-small leading-snug"
            >
              <DrawnCover cover={writer.cover} />
              <strong className="mt-2.5 mb-0.5 block font-read text-[15px] leading-tight font-medium">
                {writer.name}
              </strong>
              {turned(ageIn(writer, shown.year), writer.about)}
              <span className="block text-soft">
                {lifeYears(writer.birth, writer.death, writer.about)}
              </span>
              <span className="block text-soft">
                {count(writer.books)} {writer.books === 1 ? 'book' : 'books'}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {writers.length < total && shown.year === year && (
        <button
          type="button"
          className="mt-10 button"
          disabled={state === 'loading'}
          onClick={() => load(year, shown.pages + 1)}
        >
          {state === 'loading' ? 'Looking for more' : 'Show more writers'}
        </button>
      )}
    </>
  )
}

const rest = (time: number) =>
  new Promise((resolve) => setTimeout(resolve, time))

function words(total: number, year: number): string {
  if (total === 0) return `We know nobody who was alive in ${yearText(year)}.`
  if (total === 1) return `One writer was alive in ${yearText(year)}.`
  return `${count(total)} writers were alive in ${yearText(year)}. The most read ones come first.`
}
