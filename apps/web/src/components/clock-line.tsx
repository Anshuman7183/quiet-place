'use client'

import { useSyncExternalStore } from 'react'

/** "It is 7:18 AM. The light comes from the window." */
export function ClockLine() {
  // The server doesn't know the time of the reader, so it leaves it out. It is
  // left out too if the reader chose another light than the one of the hour.
  const time = useSyncExternalStore(watchClock, readClock, () => '')
  return (
    <p className="mt-4 min-h-6 text-[15px] text-(--room-soft)">
      {time}
      <span className="in-day">The light comes from the window.</span>
      <span className="in-evening">The lamp is on.</span>
      <span className="in-night">Everything is dark except the lamp.</span>
    </p>
  )
}

function readClock(): string {
  try {
    if (localStorage.getItem('light')) return ''
  } catch {
    // Storage is forbidden here, so nothing was chosen.
  }
  const time = new Date().toLocaleTimeString('en', {
    hour: 'numeric',
    minute: '2-digit',
  })
  return `It is ${time}. `
}

function watchClock(onChange: () => void) {
  const timer = setInterval(onChange, 10_000)
  addEventListener('click', onChange) // perhaps on the button for the light
  return () => {
    clearInterval(timer)
    removeEventListener('click', onChange)
  }
}
