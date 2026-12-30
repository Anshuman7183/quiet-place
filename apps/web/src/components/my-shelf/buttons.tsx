'use client'

import Link from 'next/link'
import { toggleBook, useIsOnShelf, useShelf } from '@/lib/my-shelf'

type Props = { id: number; title: string }

/** The bookmark on a cover. It is always there on a phone, which can't point. */
export function Bookmark({ id, title }: Props) {
  const isOn = useIsOnShelf(id)
  return (
    <button
      type="button"
      aria-pressed={isOn}
      aria-label={`Save ${title} to my shelf`}
      onClick={() => toggleBook(id, title)}
      className="absolute -top-1.75 right-0 size-11 opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 aria-pressed:opacity-100 [@media(hover:none)]:opacity-100"
    >
      <svg
        viewBox="0 0 17 27"
        aria-hidden
        className={`mx-auto mb-auto block h-6.75 w-4.25 overflow-visible stroke-[2.5] ${isOn ? 'fill-white stroke-[#0b2024]' : 'fill-[#0b202466] stroke-white'}`}
      >
        <path d="M1 0H16V25L8.5 19 1 25Z" />
      </svg>
    </button>
  )
}

/** The same with words, on the page of a book. */
export function SaveButton({ id, title }: Props) {
  const isOn = useIsOnShelf(id)
  return (
    <button
      type="button"
      aria-pressed={isOn}
      onClick={() => toggleBook(id, title)}
      className="button"
    >
      {isOn ? 'Saved to my shelf' : 'Save to my shelf'}
    </button>
  )
}

/** The link in the header, with the number of saved books. */
export function ShelfLink({ className }: { className?: string }) {
  const books = useShelf()?.length ?? 0
  return (
    <Link href="/shelf" className={className}>
      My shelf
      <span className="inline-grid h-5.5 min-w-5.5 place-items-center rounded-full bg-(--lamp) px-1.5 text-[13px] text-[#0b2024]">
        {books}
        <span className="sr-only"> {books === 1 ? 'book' : 'books'}</span>
      </span>
    </Link>
  )
}
