'use client'

import { useEffect, useRef, useState } from 'react'
import {
  askAssistant,
  readMode,
  type Answer,
  type Mode,
  type NoAnswer,
} from '@/lib/assistant'
import {
  cutPassages,
  findPassages,
  type Passage,
} from '@/lib/book-text/find-passages'
import type { Part } from '@/lib/book-text/format'
import { accessCode, consent } from '@/lib/remembered'
import { AccessCode } from './access-code'
import { Consent } from './consent'

/** The last question. The reader keeps it while the panel is closed. */
export type Asked = {
  question: string
  isWholeBook: boolean
  passages: Passage[] // the best ones for the question
  // "passages-only": this question never left the browser.
  state: 'not-asked' | 'passages-only' | 'asking' | 'waking' | Answer | NoAnswer
}
/** The panel was closed: a question without an answer yet is stopped. */
export const stopAsking = (asked: Asked): Asked =>
  asked.state === 'asking' || asked.state === 'waking'
    ? { ...asked, state: 'not-asked' }
    : asked
export const NOT_ASKED: Asked = {
  question: '',
  isWholeBook: false,
  passages: [],
  state: 'not-asked',
}

let lastMode: Mode = 'open' // known from the last time the panel was open
const SHOWN = 3
const EXCERPT = 260

type Props = {
  id: number
  language?: string
  parts: Part[] // that have arrived
  place: number // the first block on the screen
  isWhole: boolean // all parts are here
  asked: Asked
  onAsked: (asked: Asked) => void
  go: (block: number) => void
}

/**
 * A question about the book. Everybody gets the best passages, found in the browser.
 * The question goes to the assistant only if the reader has turned it on.
 */
export function AskPanel(props: Props) {
  const { id, parts, place, isWhole, asked, onAsked } = props
  const code = accessCode.useIt()
  const isWanted = consent.useIt() === 'yes'
  const form = useRef<HTMLFormElement>(null)
  // Until the service has answered: as the last time, or open.
  const [mode, setMode] = useState<Mode>(lastMode)
  const isOn = mode === 'code' ? Boolean(code) : mode === 'open' && isWanted
  const question = useRef<AbortController>(null)
  useEffect(() => () => question.current?.abort(), [])

  const know = (next: Mode) => setMode((lastMode = next))
  useEffect(() => {
    const cancel = new AbortController()
    void readMode(cancel.signal).then((next) => {
      if (next && !cancel.signal.aborted) setMode((lastMode = next))
    })
    return () => cancel.abort()
  }, [])

  async function ask(mayLeave: boolean) {
    if (!form.current) return
    const typed = new FormData(form.current)
    const words = String(typed.get('question')).trim()
    if (words.length < 3) return
    const isWholeBook = typed.has('whole')
    question.current?.abort()
    const cancel = (question.current = new AbortController())

    // Nothing after this place leaves the browser, and nothing of it is shown.
    const passages = findPassages(
      words,
      cutPassages(parts, isWholeBook ? Infinity : place),
    )
    const now = { question: words, isWholeBook, passages }
    if (!mayLeave) return onAsked({ ...now, state: 'passages-only' })
    if (passages.length === 0)
      return onAsked({
        ...now,
        state: { status: 'not_in_book', answer: '', quotes: [] },
      })
    onAsked({ ...now, state: 'asking' })
    const state = await askAssistant(
      {
        code: mode === 'code' ? (code ?? '') : '',
        id,
        question: words,
        passages,
        readUntil: isWholeBook ? null : place,
      },
      cancel.signal,
      () => {
        if (!cancel.signal.aborted) onAsked({ ...now, state: 'waking' })
      },
    )
    if (cancel.signal.aborted) return
    if (state === 'wrong-code') accessCode.write(null) // it was changed
    if (state === 'needs-code') know('code') // the owner has just set one
    if (state === 'elsewhere') know('elsewhere')
    onAsked({ ...now, state })
  }

  return (
    <>
      <form
        ref={form}
        onSubmit={(event) => {
          event.preventDefault()
          void ask(isOn)
        }}
      >
        <label htmlFor="question" className="block">
          Your question
        </label>
        <textarea
          id="question"
          name="question"
          required
          minLength={3}
          maxLength={300}
          rows={2}
          defaultValue={asked.question}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' || event.shiftKey) return
            event.preventDefault()
            event.currentTarget.form?.requestSubmit()
          }}
          className="mt-2 w-full rounded-xl border border-edge bg-page p-3 text-ink"
        />
        <label className="flex min-h-11 items-center gap-2.5">
          <input
            type="checkbox"
            name="whole"
            disabled={!isWhole}
            defaultChecked={asked.isWholeBook}
            className="size-4.5 accent-(--accent)"
          />
          <span>
            Search the whole book{' '}
            <small className="text-small text-soft">
              {isWhole ? '(can tell you the end)' : '(it is still arriving)'}
            </small>
          </span>
        </label>
        <button className="mt-2 button button-full">Ask</button>
      </form>
      {mode === 'code' && <AccessCode />}
      {mode === 'open' && <Consent onYes={() => void ask(true)} />}
      {(mode === 'off' || mode === 'elsewhere') && (
        <p className="mt-4 text-small text-soft">
          Shows the places in the book that have your words. Your question stays
          in this browser.
          {mode === 'elsewhere' &&
            ' The AI assistant can’t answer in your country.'}
        </p>
      )}
      <Result {...props} />
    </>
  )
}

const MESSAGES: Record<NoAnswer | 'passages' | 'limit', string> = {
  'needs-code': 'The assistant needs an access code now.',
  'wrong-code':
    'Your access code no longer works, so it was removed. Perhaps there is a new one.',
  'too-many-tries':
    'There were too many wrong access codes. Please try again later.',
  asleep: 'The assistant is not answering now.',
  elsewhere: 'The assistant can’t answer in your country.',
  passages: 'The assistant found no answer that it can prove.',
  limit: 'The assistant has reached its free limit. Please try again later.',
}

function Result({ language, asked, go }: Props) {
  const { state, passages } = asked
  if (state === 'not-asked') return null
  const answer = typeof state === 'object' ? state : null

  if (answer?.status === 'answer')
    return (
      <section aria-label="Answer" className="mt-6">
        <p role="status" dir="auto" className="text-lead">
          {answer.answer}
        </p>
        <h3 className="mt-5 text-small text-soft">
          {answer.quotes.length === 1
            ? 'From the book'
            : 'From the book, word for word'}
        </h3>
        <List
          language={language}
          go={go}
          items={answer.quotes.map(({ block, text }) => [block, `“${text}”`])}
        />
      </section>
    )
  if (answer?.status === 'not_in_book')
    return (
      <p role="status" className="mt-6 text-lead">
        {asked.isWholeBook
          ? 'The book doesn’t say.'
          : 'The book doesn’t say, as far as you have read.'}
      </p>
    )
  if (state === 'passages-only' && passages.length === 0)
    return (
      <p role="status" className="mt-6 text-lead">
        {asked.isWholeBook
          ? 'No passage has words from your question. Try other words.'
          : 'No passage has words from your question, as far as you have read.'}
      </p>
    )
  const found = 'These passages have words from your question'
  if (state === 'passages-only')
    return (
      <section aria-label="Passages" className="mt-6">
        <p role="status" className="text-small text-soft">
          {found}
        </p>
        <Best language={language} go={go} passages={passages} />
      </section>
    )
  const message =
    state === 'waking'
      ? 'Waking the assistant, this can take a minute…'
      : state === 'asking'
        ? 'Reading the passages…'
        : MESSAGES[answer ? (answer.status as 'passages') : (state as NoAnswer)]
  return (
    <section aria-label="Answer" className="mt-6">
      <p role="status">{message}</p>
      {state !== 'asking' && (
        <>
          <h3 className="mt-5 text-small text-soft">{found}</h3>
          <Best language={language} go={go} passages={passages} />
        </>
      )}
    </section>
  )
}

const Best = ({
  passages,
  ...rest
}: Pick<Props, 'language' | 'go'> & { passages: Passage[] }) => (
  <List
    {...rest}
    items={passages
      .slice(0, SHOWN)
      .map(({ first, text }) => [first, excerpt(text)])}
  />
)

/** Places in the book. A tap goes there. */
const List = (props: {
  items: [block: number, words: string][]
  language?: string
  go: (block: number) => void
}) => (
  <ul className="mt-2 grid gap-2.5">
    {props.items.map(([block, words], index) => (
      <li key={index}>
        <button
          type="button"
          onClick={() => props.go(block)}
          className="min-h-11 w-full rounded-xl border border-line p-3.5 text-start hover:border-edge"
        >
          <span
            lang={props.language}
            dir="auto"
            className="block font-read whitespace-pre-line"
          >
            {words}
          </span>
          <span className="mt-1.5 block text-small link">Go to this place</span>
        </button>
      </li>
    ))}
  </ul>
)

const excerpt = (text: string) =>
  text.length <= EXCERPT
    ? text
    : `${text.slice(0, EXCERPT).replace(/\s+\S*$/, '')}…`
