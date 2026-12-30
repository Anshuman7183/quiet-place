'use client'

import type { Cover } from '@quiet-place/shared'
import {
  createContext,
  use,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { DrawnCover } from './drawn-cover'

const Covers = createContext<Record<string, Cover>>({})

/**
 * Around books that are far down a page. Their drawings are the heaviest part of a
 * page, so they come only when the reader is close.
 */
export function LateCovers(props: { ids: number[]; children: ReactNode }) {
  const place = useRef<HTMLDivElement>(null)
  const [covers, setCovers] = useState<Record<string, Cover>>({})
  const ids = props.ids.join()
  useEffect(() => {
    if (!place.current || !ids) return
    // The browser skips what is inside a far part of the page, but not the part itself.
    const part = place.current.closest('section') ?? place.current
    const stop = new AbortController()
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return
        watch.disconnect()
        fetch(`/api/covers?ids=${ids}`, { signal: stop.signal })
          .then((answer) => (answer.ok ? answer.json() : {}))
          .then(setCovers)
          .catch(() => {}) // titles and links work without the drawings
      },
      { rootMargin: '900px' },
    )
    watch.observe(part)
    return () => {
      watch.disconnect()
      stop.abort()
    }
  }, [ids])
  return (
    <div ref={place}>
      <Covers value={covers}>{props.children}</Covers>
    </div>
  )
}

/** The cover of one book in there, and until it comes only its colour. */
export function LateCover({ id, colour }: { id: number; colour?: string }) {
  const cover = use(Covers)[id]
  if (cover) return <DrawnCover cover={cover} />
  return (
    <span
      aria-hidden
      className="block aspect-2/3 rounded-[2px_5px_5px_2px]"
      style={{ background: colour }}
    />
  )
}
