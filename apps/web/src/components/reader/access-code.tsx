'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { checkCode, type NoAnswer } from '@/lib/assistant'
import { accessCode } from '@/lib/remembered'

const Notice = () => (
  <p className="text-small text-soft">
    With an access code, your question goes to an AI service of Google. Google
    may keep it and people may read it, so don’t type private things. For
    readers of 18 and older. Answers can be wrong.
  </p>
)

const MESSAGES: Record<NoAnswer | 'checking' | 'waking', string> = {
  checking: 'Checking the code…',
  waking: 'Waking the assistant, this can take a minute…',
  'wrong-code':
    'This code is not right. Please look at it again: capital letters count.',
  'needs-code': 'Please enter the code.',
  'too-many-tries': 'There were too many wrong codes. Please try again later.',
  asleep:
    'The assistant is not answering now, so the code could not be checked. The passages still work.',
  elsewhere: 'The assistant can’t answer in your country, even with a code.',
}

/** For the time when the owner has set a code. Without it, only passages are shown. */
export function AccessCode() {
  const code = accessCode.useIt()
  const [isOpen, setIsOpen] = useState(false)
  const [state, setState] = useState<keyof typeof MESSAGES | null>(null)
  const field = useRef<HTMLInputElement>(null)
  const status = useRef<HTMLParagraphElement>(null)
  const check = useRef<AbortController>(null)
  useEffect(() => () => check.current?.abort(), [])
  useEffect(() => {
    if (isOpen) field.current?.focus()
  }, [isOpen])

  async function enter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const typed = field.current?.value.trim()
    if (!typed) return
    check.current?.abort()
    const cancel = (check.current = new AbortController())
    setState('checking')
    const found = await checkCode(typed, cancel.signal, () => {
      if (!cancel.signal.aborted) setState('waking')
    })
    if (cancel.signal.aborted) return
    if (found !== 'right') {
      setState(found)
      field.current?.focus()
      return
    }
    accessCode.write(typed)
    setState(null)
    setIsOpen(false)
    // The field is gone, so the focus needs a new place.
    requestAnimationFrame(() => status.current?.focus())
  }

  if (code)
    return (
      <div className="mt-4">
        <p ref={status} tabIndex={-1} role="status" className="mb-1">
          The assistant is on.
        </p>
        <Notice />
        <button
          type="button"
          onClick={() => accessCode.write(null)}
          className="min-h-11 link"
        >
          Remove my access code
        </button>
      </div>
    )
  return (
    <div className="mt-4">
      <p className="text-small text-soft">
        Shows the places in the book that have your words. Your question stays
        in this browser.
      </p>
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => {
          check.current?.abort()
          setState(null)
          setIsOpen(!isOpen)
        }}
        className="min-h-11 link"
      >
        I have an access code
      </button>
      {isOpen && (
        <form
          onSubmit={(event) => void enter(event)}
          className="mt-1 rounded-xl border border-line p-3.5"
        >
          <Notice />
          <label htmlFor="access-code" className="mt-3 block">
            Access code
          </label>
          <input
            ref={field}
            id="access-code"
            type="password"
            required
            maxLength={200}
            autoComplete="off"
            aria-describedby="code-state"
            aria-invalid={state === 'wrong-code'}
            className="mt-2 min-h-11 w-full rounded-xl border border-edge bg-page px-3 text-ink"
          />
          <button className="mt-3 button">Turn the assistant on</button>
          <p id="code-state" role="status" className="mt-2 empty:hidden">
            {state && MESSAGES[state]}
          </p>
        </form>
      )}
    </div>
  )
}
