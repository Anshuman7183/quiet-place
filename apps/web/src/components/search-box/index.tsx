'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import type { Suggestion } from '@/app/api/suggestions/route'
import { DrawnCover } from '../cover/drawn-cover'

const PAUSE = 200 // milliseconds after the last key
const EXAMPLES = ['sherlock', 'tagore', 'austen', 'whale']

/** The big search field of the home page, with suggestions while you type. */
export function SearchBox() {
  const router = useRouter()
  const list = useId()
  const field = useRef<HTMLInputElement>(null)
  const [text, setText] = useState('')
  const [chosen, setChosen] = useState(-1)
  const { suggestions, isSlow, forget } = useSuggestions(text)
  const isOpen = suggestions !== null
  useSlashKey(field)

  function change(words: string) {
    setText(words)
    setChosen(-1)
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === 'Escape' && isOpen) {
      event.preventDefault() // Chrome would also empty the field
      forget()
      setChosen(-1)
      return
    }
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key]
    const length = suggestions?.length ?? 0
    if (step && length > 0) {
      event.preventDefault()
      // One more place than books: the field itself, where nothing is chosen.
      const next = chosen + step
      setChosen(next >= length ? -1 : next < -1 ? length - 1 : next)
    }
    const book = suggestions?.[chosen]
    if (event.key === 'Enter' && book) {
      event.preventDefault()
      router.push(`/book/${book.id}`)
    }
  }

  return (
    <div data-searching={isOpen || undefined}>
      <div className="relative max-w-140">
        {(isOpen || isSlow) && (
          <div className="absolute inset-x-0 bottom-[calc(100%+10px)] rounded-2xl bg-white p-2 text-[#0b2024] shadow-[0_24px_60px_-16px_#000b]">
            {isSlow ? (
              <p className="px-3.5 py-3">Looking for books…</p>
            ) : (
              suggestions?.length === 0 && (
                <p className="px-3.5 py-3">No free book matches these words.</p>
              )
            )}
            <ul id={list} role="listbox" aria-label="Books">
              {suggestions?.map((book, index) => (
                // The keyboard stays in the field, see aria-activedescendant.
                <li
                  key={book.id}
                  id={`${list}-${index}`}
                  role="option"
                  aria-selected={index === chosen}
                  onClick={() => router.push(`/book/${book.id}`)}
                  className="grid cursor-pointer grid-cols-[34px_1fr_auto] items-center gap-3.5 rounded-[10px] px-2.5 py-1.5 hover:bg-[#e3eeec] aria-selected:bg-[#e3eeec]"
                >
                  <DrawnCover cover={book.cover} hasText={false} />
                  <span>
                    <span className="line-clamp-2">{book.title}</span>
                    <small className="line-clamp-1 text-small text-[#4b6166]">
                      {book.writers}
                    </small>
                  </span>
                  <small className="text-small text-[#4b6166] max-[500px]:hidden">
                    {book.genre}
                  </small>
                </li>
              ))}
            </ul>
          </div>
        )}
        <form
          action="/browse"
          role="search"
          className="flex rounded-2xl bg-white p-1.5 text-[#0b2024] shadow-[0_18px_50px_-18px_#000] outline-offset-3 focus-within:outline-3 focus-within:outline-accent"
        >
          <input
            ref={field}
            type="search"
            name="q"
            value={text}
            maxLength={100}
            autoComplete="off"
            placeholder="Try “whale” or “Tagore”"
            onChange={(event) => change(event.target.value)}
            onKeyDown={onKeyDown}
            onBlur={() => setTimeout(forget, 150)} // after a click on a book
            role="combobox"
            aria-label="Search all books by title, author or subject"
            aria-autocomplete="list"
            aria-expanded={isOpen}
            aria-controls={list}
            aria-activedescendant={
              chosen >= 0 ? `${list}-${chosen}` : undefined
            }
            className="min-h-13 w-0 flex-1 bg-transparent px-4 text-lg outline-none placeholder:text-[#4b6166]"
          />
          <button className="rounded-[11px] bg-[#0b2024] px-5.5 font-semibold text-white max-[350px]:px-3.5">
            Search
          </button>
        </form>
        <p role="status" className="sr-only">
          {isSlow
            ? 'Looking for books'
            : isOpen && `${suggestions.length} suggestions`}
        </p>
      </div>
      <p className="mt-3.5 flex flex-wrap gap-x-4.5 gap-y-1 text-(--room-soft)">
        {EXAMPLES.map((words) => (
          <button
            key={words}
            type="button"
            onClick={() => {
              change(words)
              field.current?.focus()
            }}
            className="min-h-11 link hover:text-accent"
          >
            {words}
          </button>
        ))}
        {/* On wider screens it is in the header. */}
        <a
          href="/surprise"
          className="inline-flex min-h-11 items-center link hover:text-accent min-[801px]:hidden"
        >
          Surprise me
        </a>
      </p>
    </div>
  )
}

/** Null while there is nothing to show. */
function useSuggestions(text: string) {
  const [suggestions, setSuggestions] = useState<Suggestion[] | null>(null)
  const [isSlow, setIsSlow] = useState(false)
  const words = text.trim()
  const [asked, setAsked] = useState(words)
  if (asked !== words) {
    setAsked(words)
    if (words.length < 2) setSuggestions(null)
  }
  useEffect(() => {
    if (words.length < 2) return
    // A new letter stops the timer, and the question that is still on its way.
    const stop = new AbortController()
    const slow = setTimeout(() => setIsSlow(true), PAUSE + 1_000)
    const timer = setTimeout(async () => {
      try {
        const answer = await fetch(
          `/api/suggestions?q=${encodeURIComponent(words.toLowerCase())}`,
          { signal: stop.signal },
        )
        if (answer.ok) setSuggestions(await answer.json())
      } catch {
        // Stopped, or no connection. The Search button still works.
      }
      if (stop.signal.aborted) return
      clearTimeout(slow)
      setIsSlow(false)
    }, PAUSE)
    return () => {
      clearTimeout(timer)
      clearTimeout(slow)
      setIsSlow(false)
      stop.abort()
    }
  }, [words])
  function forget() {
    setSuggestions(null)
    setIsSlow(false)
  }
  return { suggestions, isSlow, forget }
}

/** "/" goes to the search field, unless somebody is writing. */
function useSlashKey(field: React.RefObject<HTMLInputElement | null>) {
  useEffect(() => {
    const listen = (event: globalThis.KeyboardEvent) => {
      const isWriting = /^(INPUT|SELECT|TEXTAREA)$/.test(
        document.activeElement?.tagName ?? '',
      )
      if (event.key !== '/' || isWriting) return
      event.preventDefault()
      field.current?.focus()
    }
    addEventListener('keydown', listen)
    return () => removeEventListener('keydown', listen)
  }, [field])
}
