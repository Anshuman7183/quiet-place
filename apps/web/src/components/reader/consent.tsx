'use client'

import { useRef } from 'react'
import { consent } from '@/lib/remembered'

/**
 * While the assistant is open to everybody: says once where a question goes. The
 * assistant starts only after a yes. Without it, only passages are shown.
 */
export function Consent({ onYes }: { onYes: () => void }) {
  const answer = consent.useIt()
  const place = useRef<HTMLDivElement>(null)
  function choose(next: 'yes' | 'no' | null) {
    consent.write(next)
    // The button is gone, so the focus needs a new place.
    requestAnimationFrame(() => place.current?.focus())
  }

  return (
    <div ref={place} tabIndex={-1} className="mt-4 text-small text-soft">
      {answer === 'yes' && (
        <>
          <p>
            The assistant is on. Your questions go to an AI service of Google,
            so don’t type private things. Answers can be wrong.
          </p>
          <button
            type="button"
            onClick={() => choose('no')}
            className="min-h-11 link"
          >
            Turn the assistant off
          </button>
        </>
      )}
      {answer === 'no' && (
        <>
          <p>
            Shows the places in the book that have your words. Your question
            stays in this browser.
          </p>
          <button
            type="button"
            onClick={() => choose(null)}
            className="min-h-11 link"
          >
            Turn the AI assistant on
          </button>
        </>
      )}
      {answer !== 'yes' && answer !== 'no' && (
        <section
          aria-labelledby="ask-an-ai"
          className="rounded-xl border border-line p-3.5"
        >
          <h3 id="ask-an-ai" className="text-lead text-ink">
            Do you want an answer from an AI?
          </h3>
          <ul className="mt-2 grid list-disc gap-1 ps-5">
            <li>
              Your questions go to an AI service of Google, with passages of
              this book. Google may keep them, and people may read them.
            </li>
            <li>Don’t type private things.</li>
            <li>Answers can be wrong.</li>
            <li>It is only for people of 18 and older.</li>
          </ul>
          <p className="mt-2">Without it, you get the passages alone.</p>
          <div className="mt-3 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => {
                choose('yes')
                onYes()
              }}
              className="button"
            >
              I am 18 or older, turn it on
            </button>
            <button
              type="button"
              onClick={() => choose('no')}
              className="button"
            >
              Only passages
            </button>
          </div>
        </section>
      )}
    </div>
  )
}
