import type { Metadata } from 'next'
import { Suspense } from 'react'
import { WholeTime } from '@/components/time-walk/whole-time'
import { parseYear, readAlive } from '@/lib/alive'
import { readWriters } from '@/lib/writers'

export const metadata: Metadata = {
  title: 'Walk through time · Quiet Place',
  description:
    'Choose a year and see which writers were alive, how old they were, and what they wrote.',
}

export default function TimePage({ searchParams }: PageProps<'/time'>) {
  return (
    <main className="grow bg-[#0b5a60] px-gutter py-band text-white [--accent:var(--lamp)] [--soft:#c9e3e1]">
      <div className="mx-auto max-w-310">
        <h1 className="text-title">Which writers were alive together?</h1>
        <p className="mt-4 max-w-[60ch] text-lead text-soft">
          Choose a year. The lines are the lives of our most read writers. Below
          them stands everybody in the catalogue who was alive then.
        </p>
        <Suspense
          fallback={
            <p role="status" className="mt-10 min-h-[80vh] text-lead">
              Looking for the writers
            </p>
          }
        >
          {searchParams.then(({ year }) => (
            <Writers year={parseYear(year)} />
          ))}
        </Suspense>
        <p className="mt-band max-w-[60ch] text-small text-soft">
          “About” means that the catalogues are not sure of the years. Writers
          without a known year of birth or death are not here.
        </p>
      </div>
    </main>
  )
}

async function Writers({ year }: { year: number }) {
  const [mostRead, first] = await Promise.all([
    readWriters(),
    readAlive(year, 1),
  ])
  return <WholeTime mostRead={mostRead} startsAt={year} first={first} />
}
