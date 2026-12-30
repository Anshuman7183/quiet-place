import type { Metadata } from 'next'
import Link from 'next/link'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { LitWall } from '@/components/lit-wall'
import { readGenres } from '@/lib/catalogue'
import { readChosen } from './books'
import {
  LONGEST_TITLES,
  LONGEST_WORDS,
  ONE_IN_EACH_LANGUAGE,
  ONE_LETTER_TITLES,
  WALL,
} from './chosen-ids'
import { CoverGrid } from './cover-grid'

// A page for the review of Stage 4, part 1. It goes away before the new design
// is live.
export const metadata: Metadata = {
  title: '200 covers · Quiet Place',
  robots: { index: false },
}

const PARTS = [
  {
    title: 'One title in each of the 140 languages',
    ids: ONE_IN_EACH_LANGUAGE,
  },
  { title: 'The 50 longest titles', ids: LONGEST_TITLES },
  { title: 'Titles that are or begin with one letter', ids: ONE_LETTER_TITLES },
  { title: 'The longest single words', ids: LONGEST_WORDS },
]

export default function CoversPage() {
  return (
    <main>
      <Suspense fallback={<p className="p-gutter">Drawing the covers…</p>}>
        <Covers />
      </Suspense>
    </main>
  )
}

async function Covers() {
  await connection()
  const loaded = await Promise.all([
    readChosen([...WALL, ...PARTS.flatMap(({ ids }) => ids)]),
    readGenres(),
  ]).catch(() => null)
  const [books, genres] = loaded ?? []
  if (!books || !genres) {
    return <p className="p-gutter">The database is not answering right now.</p>
  }
  const pick = (ids: number[]) =>
    ids.flatMap((id) => {
      const book = books.get(id)
      return book ? [book] : []
    })
  return (
    <>
      <LitWall books={pick(WALL)}>
        <h1 className="max-w-[9.5em] text-hero">
          200 covers, drawn from real books
        </h1>
        <p className="mt-7 max-w-[37ch] text-lead">
          <span className="in-day">The light comes from the window.</span>
          <span className="in-evening">The lamp is on.</span>
          <span className="in-night">
            Everything is dark except the lamp.
          </span>{' '}
          Change it with the button at the top.
        </p>
      </LitWall>

      <div className="mx-auto grid max-w-310 gap-band px-gutter py-band">
        <section>
          <h2 className="text-part">Covers that move all the time</h2>
          <p className="mt-2.5 max-w-[56ch] text-soft">
            As the one on a book page will. All other covers move when you point
            at them or reach them with the Tab key.
          </p>
          <CoverGrid books={pick(WALL.slice(0, 6))} areLive />
        </section>
        <section>
          <h2 className="text-part">60 covers of one genre</h2>
          <ul className="mt-6 flex flex-wrap gap-x-6">
            {genres.map(({ id, name }) => (
              <li key={id}>
                <Link
                  href={`/covers/${id}`}
                  prefetch={false}
                  className="inline-block py-2.5 link"
                >
                  {name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
        {PARTS.map(({ title, ids }) => (
          <section key={title}>
            <h2 className="text-part">{title}</h2>
            <CoverGrid books={pick(ids)} />
          </section>
        ))}
      </div>
    </>
  )
}
