'use client'

import Link from 'next/link'
import { useState } from 'react'

type Props = { id: number; title: string; language?: string; scan: string }

/**
 * The Internet Archive's own reader, in the frame that it offers to other sites. A
 * page can't see if a frame from another site works, so the plain link always stays.
 */
export function ScanReader({ id, title, language, scan }: Props) {
  const [isHere, setIsHere] = useState(false)
  const item = encodeURIComponent(scan)
  return (
    <main className="flex h-[calc(100dvh-var(--spacing-header)-1px)] min-h-105 flex-col">
      <div className="flex flex-wrap items-center gap-x-5 px-gutter py-1">
        <Link
          href={`/book/${id}`}
          aria-label={`Back to the page of ${title}`}
          className="inline-flex min-h-11 min-w-0 flex-1 items-center gap-2"
        >
          <span aria-hidden>←</span>
          <span
            lang={language}
            dir="auto"
            className="truncate font-read text-lg"
          >
            {title}
          </span>
        </Link>
        <a
          href={`https://archive.org/details/${item}`}
          className="inline-flex min-h-11 items-center text-small link"
        >
          Open at the Internet Archive
        </a>
      </div>
      <h1 className="sr-only">{title}</h1>
      <div className="relative flex-1 bg-mist">
        {!isHere && (
          <p
            role="status"
            className="absolute inset-0 grid place-items-center px-gutter text-center text-soft"
          >
            Fetching the scan from the Internet Archive. This can take a few
            seconds…
          </p>
        )}
        <iframe
          src={`https://archive.org/embed/${item}`}
          title={`Scan of ${title}`}
          allowFullScreen
          onLoad={() => setIsHere(true)}
          className="absolute inset-0 size-full"
        />
      </div>
    </main>
  )
}
