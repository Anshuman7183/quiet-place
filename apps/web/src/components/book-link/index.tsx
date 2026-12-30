'use client'

import Link from 'next/link'
import { ViewTransition, useState, type ReactNode } from 'react'
import { rememberCover } from './opened-cover'

/** Two covers with this name are one thing for the browser: the first grows
 * into the second. Only one cover on a page may have it, the opened one. */
export const OPENED = 'opened-cover'

type Props = {
  id: number
  cover: ReactNode
  children?: ReactNode // below the cover
  className?: string
  tabIndex?: number
}

/** A link to a book. Its cover grows into the page of the book. */
export function BookLink({ id, cover, children, ...props }: Props) {
  const [isOpening, setIsOpening] = useState(false)
  return (
    <Link
      {...props}
      href={`/book/${id}`}
      prefetch={false}
      onClick={(event) => {
        rememberCover(event.currentTarget)
        setIsOpening(true)
      }}
    >
      <ViewTransition
        name={isOpening ? OPENED : undefined}
        share="grow"
        default="none"
      >
        <span data-cover className="block">
          {cover}
        </span>
      </ViewTransition>
      {children}
    </Link>
  )
}
