'use client'

import Link from 'next/link'
import { usePlaces } from '@/lib/reading'

/** The main button of a book. It knows if somebody has begun this one. */
export function ReadButton({ id, title }: { id: number; title?: string }) {
  const place = usePlaces()[id]
  return (
    <Link
      href={`/book/${id}/read`}
      prefetch={false}
      className="button button-full"
    >
      {!place ? 'Read' : title ? 'Continue' : 'Continue reading'}
      {title && <span className="sr-only"> {title}</span>}
      {place && place.share !== null && <span>{place.share}%</span>}
    </Link>
  )
}
