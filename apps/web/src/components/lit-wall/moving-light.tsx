'use client'

import { useEffect, useRef, useState } from 'react'
import styles from './lit-wall.module.css'
import { moveLight } from './move-light'

/** Follows the pointer, and drifts slowly when nobody moves it. */
export function MovingLight() {
  const light = useRef<HTMLDivElement>(null)
  const [isHeld, setIsHeld] = useState(false)

  // The header is clear only while the wall is behind it.
  useEffect(() => {
    const room = light.current?.parentElement
    if (!room) return
    const watch = new IntersectionObserver(
      ([entry]) => {
        room.toggleAttribute('data-passed', !entry?.isIntersecting)
      },
      { rootMargin: '-90px 0px 0px' },
    )
    watch.observe(room)
    return () => watch.disconnect()
  }, [])

  useEffect(() => {
    const element = light.current
    const room = element?.parentElement
    if (!element || !room || isHeld) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    return moveLight(element, room)
  }, [isHeld])

  return (
    <>
      <div ref={light} className={styles.light}>
        <div className={styles.lamp} />
        <svg viewBox="0 0 900 600" aria-hidden className={styles.window}>
          <path
            fillRule="evenodd"
            d="M0 0H900V600H0ZM366 238 442 226 448 290 372 302ZM452 224.5 528 212.5 534 276.5 458 288.5ZM373 312 449 300 455 364 379 376ZM459 298.5 535 286.5 541 350.5 465 362.5Z"
          />
        </svg>
      </div>
      <button
        type="button"
        onClick={() => setIsHeld(!isHeld)}
        className={styles.hold}
      >
        <span className="sr-only">
          {isHeld ? 'Let the light move' : 'Hold the light still'}
        </span>
        <svg viewBox="0 0 16 16" aria-hidden>
          <path d={isHeld ? 'M4 2v12l10-6Z' : 'M3 2h4v12H3ZM9 2h4v12H9Z'} />
        </svg>
      </button>
    </>
  )
}
