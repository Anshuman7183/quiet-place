'use client'

import Link from 'next/link'
import { toggleBook, useIsOnShelf, useShelf } from '@/lib/my-shelf'
import styles from './bookmark.module.css'

type Props = { id: number; title: string }

/** The bookmark on a cover. */
export function Bookmark({ id, title }: Props) {
  const isOn = useIsOnShelf(id)
  return (
    <button
      type="button"
      aria-pressed={isOn}
      aria-label={`Save ${title} to my shelf`}
      onClick={() => toggleBook(id, title)}
      className={styles.bookmark}
    />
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
        <span aria-hidden>{books > 99 ? '99+' : books}</span>
        <span className="sr-only">
          , {books} {books === 1 ? 'book' : 'books'}
        </span>
      </span>
    </Link>
  )
}
