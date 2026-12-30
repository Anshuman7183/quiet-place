'use client'

import { useState, type ReactNode } from 'react'
import type { GoogleAnswer, GoogleBook } from '@/lib/google-books'
import { shopLinks } from '@/lib/shops'

/** Searches in three shops, each in a new tab. */
function ShopLinks({ words }: { words: string }) {
  return shopLinks(words).map(([name, address]) => (
    <a
      key={name}
      href={address}
      target="_blank"
      rel="noopener noreferrer nofollow"
      className="button"
    >
      {name}
      <span className="sr-only">, opens in a new tab</span>
      <svg
        viewBox="0 0 12 12"
        aria-hidden
        className="size-3 fill-none stroke-current stroke-[1.6]"
      >
        <path d="M4 2H2v8h8V8M7 1.5h3.5V5M10.5 1.5 5.5 6.5" />
      </svg>
    </a>
  ))
}

type Question = { address: string; body: object }
type State = 'quiet' | 'asking' | { answer: GoogleAnswer; time: string }

/** Asks our own server, and only when somebody presses the button. */
function useGoogle({ address, body }: Question) {
  const [state, setState] = useState<State>('quiet')
  async function ask() {
    setState('asking')
    const answer = await fetch(address, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
      .then((response) => response.json() as Promise<GoogleAnswer>)
      .catch(() => null)
    const time = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    })
    setState({ answer, time })
  }
  return { state, ask }
}

/** Low on the page of a book. Reading for free always comes first. */
export function BuyACopy(props: {
  id: number
  words: string
  hasPrices: boolean // false without the key for Google Books
}) {
  const { state, ask } = useGoogle({
    address: '/api/price',
    body: { id: props.id },
  })
  return (
    <>
      <div className="flex flex-wrap gap-3">
        <ShopLinks words={props.words} />
        {props.hasPrices && typeof state === 'string' && (
          <button
            type="button"
            aria-disabled={state === 'asking'}
            onClick={() => state === 'quiet' && ask()}
            className="min-h-11.5 px-2 font-medium link"
          >
            {state === 'asking' ? 'Checking the price' : 'Check price'}
          </button>
        )}
      </div>
      <div role="status">
        {typeof state === 'object' &&
          (state.answer?.[0] ? (
            <FromGoogle>
              <p>
                Google Play e-book:{' '}
                <strong className="font-semibold">
                  {state.answer[0].price}
                </strong>
                <span className="text-soft">
                  {' '}
                  in India, checked at {state.time}
                </span>
              </p>
              <GoogleTitle book={state.answer[0]} />
            </FromGoogle>
          ) : (
            <p className="mt-5 text-soft">
              {state.answer
                ? 'Google Play doesn’t sell this e-book in India right now.'
                : 'We can’t check prices right now. The shops show theirs.'}
            </p>
          ))}
      </div>
    </>
  )
}

/** For a search without a match. These books are never part of our library. */
export function FindInShops(props: { words: string; hasPrices: boolean }) {
  const [isOpen, setIsOpen] = useState(false)
  const { state, ask } = useGoogle({
    address: '/api/shops',
    body: { words: props.words },
  })
  const answer = typeof state === 'object' ? state.answer : null
  return (
    <section
      aria-labelledby="not-free"
      className="mt-10 max-w-190 rounded-2xl border border-edge p-[clamp(20px,3vw,32px)]"
    >
      <h2 id="not-free" className="text-2xl font-light">
        This book isn’t free to read
      </h2>
      <p className="mt-2.5 max-w-[56ch] text-soft">
        We have no free book called “{props.words}”. It may still be under
        copyright, or its title may be written in another way.
      </p>
      {!isOpen && (
        <button
          type="button"
          onClick={() => {
            setIsOpen(true)
            if (props.hasPrices) void ask()
          }}
          className="mt-5 button button-full"
        >
          Find it in shops
        </button>
      )}
      <div role="status">
        {isOpen && (
          <>
            <p className="mt-5 mb-3">Search for it in a shop:</p>
            <div className="flex flex-wrap gap-3">
              <ShopLinks words={props.words} />
            </div>
            {state === 'asking' && (
              <p className="mt-5 text-soft">Asking Google Books</p>
            )}
            {answer && answer.length > 0 && (
              <FromGoogle>
                <h3 className="font-ui font-semibold">
                  Google Books search results
                </h3>
                <p className="text-small text-soft">
                  These books are not in our library. Prices are for the Google
                  Play e-book in India, checked at{' '}
                  {typeof state === 'object' && state.time}.
                </p>
                <ul>
                  {answer.map((book, place) => (
                    <li key={place} className="mt-3 border-t border-line pt-3">
                      <GoogleTitle book={book} />
                      {book.price && <p>Google Play e-book: {book.price}</p>}
                    </li>
                  ))}
                </ul>
              </FromGoogle>
            )}
          </>
        )}
      </div>
    </section>
  )
}

/** Google wants its sign beside everything that comes from it. */
const FromGoogle = ({ children }: { children: ReactNode }) => (
  <div className="mt-5 rounded-xl bg-mist px-5 py-4">
    {children}
    <a
      href="https://www.google.com"
      target="_blank"
      rel="noopener noreferrer"
      className="mt-3 inline-grid min-h-11 place-items-center rounded-lg bg-white px-3"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- tiny, and must not be changed */}
      <img
        src="/powered-by-google.png"
        alt="Powered by Google"
        width={62}
        height={30}
      />
    </a>
  </div>
)

const GoogleTitle = ({ book }: { book: GoogleBook }) => (
  <p className="wrap-anywhere">
    <a
      href={book.link}
      target="_blank"
      rel="noopener noreferrer nofollow"
      className="inline-block py-1 font-read text-[19px] leading-snug link"
    >
      {book.title}
      <span className="sr-only">, at Google Books, opens in a new tab</span>
    </a>
    <span className="block text-small text-soft">
      {[book.authors.join(', '), book.year].filter(Boolean).join(', ')}
    </span>
  </p>
)
