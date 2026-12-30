'use client'

import Link from 'next/link'

/** The database did not answer in time. */
export default function BookError({ retry }: { retry: () => void }) {
  return (
    <main className="mx-auto w-full max-w-310 px-gutter py-band">
      <h1 className="text-title">We can’t reach the shelf right now</h1>
      <p className="mt-5 max-w-[50ch] text-lead text-soft">
        The catalogue is not answering. It is usually back within a minute.
      </p>
      <p className="mt-7 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => retry()}
          className="button button-full"
        >
          Try again
        </button>
        <Link href="/browse" className="button">
          Browse the books
        </Link>
      </p>
    </main>
  )
}
