'use client'

import { changeLight } from '@/lib/light'

// The page has all three, and the stylesheet shows the one for the light that is
// on. So the server doesn't need to know it.
const LIGHTS = [
  {
    show: 'in-day',
    name: 'Daylight. Change to evening light',
    icon: 'M15 11a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM11 1.5V4M11 18v2.5M1.5 11H4M18 11h2.5M4.3 4.3 6 6M16 16l1.7 1.7M4.3 17.7 6 16M16 6l1.7-1.7',
  },
  {
    show: 'in-evening',
    name: 'Evening light. Change to night light',
    icon: 'M7 3h8l4 9H3ZM11 12v7M7 19.5h8',
  },
  {
    show: 'in-night',
    name: 'Night light. Change to daylight',
    icon: 'M18.5 13A8 8 0 1 1 9 3.5a6.5 6.5 0 0 0 9.5 9.5Z',
  },
]

export function LightButton() {
  return (
    <button
      type="button"
      onClick={changeLight}
      className="grid size-11 place-items-center rounded-full hover:bg-current/12"
    >
      {LIGHTS.map(({ show, name, icon }) => (
        <span key={show} className={show}>
          <span className="sr-only">{name}</span>
          <svg
            viewBox="0 0 22 22"
            aria-hidden
            className="size-5.5 fill-none stroke-current stroke-[1.8] [stroke-linecap:round] [stroke-linejoin:round]"
          >
            <path d={icon} />
          </svg>
        </span>
      ))}
    </button>
  )
}
