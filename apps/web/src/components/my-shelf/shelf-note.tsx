'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { say, useNote } from '@/lib/my-shelf'

/**
 * Says what happened to the shelf, with a way back. It stays until the reader closes
 * it or goes to another page, so nobody has to hurry.
 */
export function ShelfNote() {
  const note = useNote()
  const undo = useRef<HTMLButtonElement>(null)
  const path = usePathname()
  useEffect(() => () => say(null), [path])
  // On My shelf the pressed button is gone with its book. The keyboard goes on here.
  useEffect(() => {
    if (note?.undo && document.activeElement === document.body)
      undo.current?.focus({ preventScroll: true })
  }, [note])

  function close(action?: () => void) {
    if (action) action()
    else say(null)
    document.getElementById('content')?.focus({ preventScroll: true })
  }

  return (
    <div role="status" className="fixed inset-x-0 bottom-0 z-30 grid px-3">
      {note && (
        <div className="on-night mx-auto mb-3 flex max-w-150 flex-wrap items-center gap-x-4 rounded-2xl border border-line bg-page py-2 pr-2 pl-5 text-ink shadow-[0_18px_50px_-18px_#000]">
          <p className="flex-[1_1_180px] py-1.5 wrap-anywhere">{note.text}</p>
          {note.undo && (
            <button
              ref={undo}
              type="button"
              onClick={() => close(note.undo)}
              className="min-h-11 px-2 font-semibold link"
            >
              Undo
            </button>
          )}
          <button
            type="button"
            onClick={() => close()}
            className="grid size-11 place-items-center rounded-full hover:bg-current/12"
          >
            <span className="sr-only">Close</span>
            <svg
              viewBox="0 0 16 16"
              aria-hidden
              className="size-4 stroke-current stroke-2"
            >
              <path d="M2 2l12 12M14 2 2 14" />
            </svg>
          </button>
        </div>
      )}
    </div>
  )
}
