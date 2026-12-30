'use client'

import {
  ViewTransition,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { OPENED } from '../book-link'
import { forgetCover, openedCover } from '../book-link/opened-cover'
import styles from './book-volume.module.css'

type Props = {
  title: string
  cover: ReactNode
  children: ReactNode // the title page inside
}

/** The book itself. A press on its cover opens it. */
export function BookVolume({ title, cover, children }: Props) {
  const [isOpen, setIsOpen] = useState(false)
  const stage = useRef<HTMLDivElement>(null)
  useEffect(forgetCover, [])

  function turn() {
    setIsOpen(!isOpen)
    const box = stage.current?.getBoundingClientRect()
    if (!isOpen && box && box.top < 70)
      stage.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }

  return (
    <div ref={stage} className={styles.stage}>
      <ViewTransition name={OPENED} share="grow" default="none">
        <div className={`${styles.volume} ${isOpen ? styles.open : ''}`}>
          <div className={styles.page} inert={!isOpen}>
            {children}
          </div>
          <button
            type="button"
            onClick={turn}
            aria-expanded={isOpen}
            className={styles.lid}
          >
            <span className="sr-only">
              {isOpen ? 'Close the book' : `Open the cover of ${title}`}
            </span>
            <span aria-hidden>{cover}</span>
            <span className={styles.inside} aria-hidden>
              <span>
                From the shelves of
                <br />
                Quiet Place
              </span>
            </span>
          </button>
        </div>
      </ViewTransition>
    </div>
  )
}

/** While the book is on its way: the cover that was just opened, or a grey one. */
export function ArrivingVolume() {
  const [cover] = useState(openedCover)
  return (
    <div className={styles.stage} aria-hidden>
      <ViewTransition name={OPENED} share="grow" default="none">
        <div className={styles.volume}>
          {cover ? (
            <span dangerouslySetInnerHTML={{ __html: cover }} />
          ) : (
            <span className="block aspect-2/3 rounded-[2px_5px_5px_2px] bg-white/10" />
          )}
        </div>
      </ViewTransition>
    </div>
  )
}
