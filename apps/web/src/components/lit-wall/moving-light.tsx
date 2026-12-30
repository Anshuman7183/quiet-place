'use client'

import { useEffect, useRef, useState } from 'react'
import styles from './lit-wall.module.css'

const QUIET_FOR = 3500 // milliseconds without the pointer, until it drifts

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
    const wantsStillness = matchMedia('(prefers-reduced-motion: reduce)')
    if (!element || !room || isHeld || wantsStillness.matches) return

    // Places are parts of the room, from 0 to 1.
    const home = { x: element.offsetLeft, y: element.offsetTop }
    const now = { x: home.x / room.clientWidth, y: home.y / room.clientHeight }
    let goal = { ...now }
    let lastMove = -Infinity
    let frame = 0

    const follow = (event: PointerEvent) => {
      const { left, top, width, height } = room.getBoundingClientRect()
      goal = {
        x: (event.clientX - left) / width,
        y: (event.clientY - top) / height,
      }
      lastMove = performance.now()
    }
    const step = (time: number) => {
      if (time - lastMove > QUIET_FOR) goal = drift(time)
      now.x += (goal.x - now.x) * 0.06
      now.y += (goal.y - now.y) * 0.06
      const x = now.x * room.clientWidth - element.offsetLeft
      const y = now.y * room.clientHeight - element.offsetTop
      element.style.transform = `translate(${x}px, ${y}px)`
      frame = requestAnimationFrame(step)
    }
    // Stands still while the wall is outside the window.
    const watch = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame)
      if (entry?.isIntersecting) frame = requestAnimationFrame(step)
    })
    watch.observe(room)
    room.addEventListener('pointermove', follow)
    return () => {
      watch.disconnect()
      cancelAnimationFrame(frame)
      room.removeEventListener('pointermove', follow)
    }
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

/** A slow loop over the part of the wall that has no words on it. */
function drift(time: number) {
  const isPhone = window.innerWidth <= 800
  const [x, wide, y, high] = isPhone
    ? [0.5, 0.34, 0.22, 0.1]
    : [0.7, 0.2, 0.45, 0.24]
  return {
    x: x + Math.sin(time / 3800) * wide,
    y: y + Math.cos(time / 5100) * high,
  }
}
