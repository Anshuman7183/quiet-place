'use client'

import Link from 'next/link'
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from 'react'
import { plainText, type Part } from '@/lib/book-text/format'
import { readLines, type Problem } from '@/lib/book-text/read-lines'
import { readPlace, savePlace, useLook } from '@/lib/reading'
import { AskPanel, NOT_ASKED, stopAsking, type Asked } from './ask'
import { Blocks } from './blocks'
import { Chapters, Panel, Settings } from './panels'
import styles from './reader.module.css'

const LEADING = { close: 1.45, normal: 1.65, wide: 1.9 }
const MEASURE = { narrow: '30em', normal: '36em', wide: '46em' }
const TOP = 84 // where a text begins below the bar, as in the stylesheet
const BUTTON =
  'inline-flex min-h-11 items-center rounded-full px-3 font-medium whitespace-nowrap hover:bg-current/12'

type Props = {
  id: number
  title: string
  language?: string
  original: string // the book at Project Gutenberg
}

/** Our own reader. It shows one part of the book at a time. */
export function Reader({ id, title, language, original }: Props) {
  const [parts, setParts] = useState<Part[]>([])
  const [length, setLength] = useState<number | null>(null) // in blocks
  const [problem, setProblem] = useState<Problem | null>(null)
  const [attempt, setAttempt] = useState(0)
  // Where to go next. It waits here until that part has arrived.
  const [wanted, setWanted] = useState<{ block: number; focus: boolean }>()
  const [shown, setShown] = useState(0) // the part on the screen
  const [block, setBlock] = useState(0) // the first block on the screen
  const [back, setBack] = useState<number | null>(null) // before a link
  const [panel, setPanel] = useState<'chapters' | 'settings' | 'ask' | null>(
    null,
  )
  const [asked, setAsked] = useState<Asked>(NOT_ASKED)
  const [isReading, setIsReading] = useState(false)
  const text = useRef<HTMLDivElement>(null)
  const lastTop = useRef(0) // where the page was, to see which way it scrolls
  const look = useLook()

  useEffect(() => {
    const stop = new AbortController()
    const place = readPlace(id)?.block ?? 0
    let arrived: Part[] = []
    let waiting = false
    // Many parts can arrive at once. The page is drawn a few times a second only.
    const show = () => {
      waiting = false
      if (!stop.signal.aborted) setParts(arrived)
    }
    void readLines(id, attempt, stop.signal, (part) => {
      if (arrived.length === 0) setWanted({ block: place, focus: false })
      arrived = [...arrived, part]
      if (!waiting) setTimeout(show, arrived.length === 1 ? 0 : 250)
      waiting = true
    }).then((end) => {
      if (stop.signal.aborted) return
      show()
      if (typeof end === 'string') setProblem(end)
      else setLength(end.blocks)
    })
    return () => stop.abort()
  }, [id, attempt])

  const known = parts.at(-1)
  const lastKnown = known ? known.first + known.blocks.length - 1 : -1
  const isWhole = length !== null
  // A place behind the end, for example after a new edition of the file: the end.
  const goal =
    wanted && (isWhole ? Math.min(wanted.block, length - 1) : wanted.block)
  const isWaiting = goal !== undefined && goal > lastKnown

  if (goal !== undefined && !isWaiting) {
    const next = parts.findLastIndex(({ first }) => first <= goal)
    if (next !== shown && next >= 0) setShown(next)
  }

  useEffect(() => {
    if (goal === undefined || isWaiting || !text.current) return
    const target = text.current.querySelector<HTMLElement>(`[data-n="${goal}"]`)
    const part = parts[shown]
    if (!target || !part) return
    if (goal === part.first) scrollTo({ top: 0, behavior: 'instant' })
    else target.scrollIntoView({ block: 'start', behavior: 'instant' })
    lastTop.current = scrollY // this jump was not somebody reading on
    if (wanted?.focus) {
      target.tabIndex = -1
      target.focus({ preventScroll: true })
    }
    setBlock(goal)
    setWanted(undefined)
    setIsReading(false)
  }, [goal, isWaiting, parts, shown, wanted])

  const go = useCallback((next: number) => {
    setPanel(null)
    setWanted({ block: next, focus: true })
  }, [])

  // While scrolling: remember the place, and let the bars fade on the way down.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    function measure() {
      timer = undefined
      const blocks = [
        ...(text.current?.querySelectorAll<HTMLElement>('[data-n]') ?? []),
      ]
      const first = blocks.find(
        (element) => element.getBoundingClientRect().bottom > TOP,
      )
      if (first) setBlock(Number(first.dataset.n))
    }
    function onScroll() {
      const moved = scrollY - lastTop.current
      if (Math.abs(moved) > 8) {
        setIsReading(moved > 0 && scrollY > 80)
        lastTop.current = scrollY
      }
      timer ??= setTimeout(measure, 200)
    }
    addEventListener('scroll', onScroll, { passive: true })
    return () => {
      removeEventListener('scroll', onScroll)
      clearTimeout(timer)
    }
  }, [])

  const part = parts[shown]
  const isAtEnd = isWhole && shown === parts.length - 1
  const share = length ? Math.round((100 * block) / length) : null
  useEffect(() => {
    // Nobody has begun a book by looking at its first lines.
    if (!part || wanted || (block === 0 && !readPlace(id))) return
    savePlace(id, { block, share, at: Date.now() })
  }, [id, block, share, part, wanted])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
        return
      if (document.querySelector('dialog[open]')) return
      if ((event.target as HTMLElement).closest?.('[role="group"]')) return
      const step =
        event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
      const next = parts[shown + step]
      if (step && next) go(next.first)
      else if (event.key === 'Tab') setIsReading(false)
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [parts, shown, go])

  const follow = useCallback(
    (event: MouseEvent, target: string) => {
      event.preventDefault()
      event.stopPropagation()
      for (const { first, blocks } of parts) {
        const index = blocks.findIndex(({ ids }) => ids?.includes(target))
        if (index < 0) continue
        const from = (event.target as HTMLElement).closest<HTMLElement>(
          '[data-n]',
        )
        setBack(Number(from?.dataset.n ?? block))
        return go(first + index)
      }
    },
    [parts, block, go],
  )

  const ids = useMemo(
    () =>
      new Set(
        parts.flatMap(({ blocks }) => blocks.flatMap((b) => b.ids ?? [])),
      ),
    [parts],
  )
  const links = {
    go: follow,
    leadsNowhere: (target: string) => isWhole && !ids.has(target),
  }
  const next = parts[shown + 1]
  const previous = parts[shown - 1]
  return (
    <div
      data-reader
      data-theme={look.theme ?? 'site'}
      className={`${styles.reader} ${isReading && back === null ? styles.isReading : ''}`}
      style={
        {
          '--size': `${look.size / 16}rem`,
          '--leading': LEADING[look.spacing],
          '--measure': MEASURE[look.width],
        } as CSSProperties
      }
    >
      <div className={styles.top} role="navigation" aria-label="Reading">
        <div className="flex min-h-16 items-center gap-1 px-gutter max-[500px]:px-2">
          <Link
            href={`/book/${id}`}
            aria-label={`Back to the page of ${title}`}
            className={`${BUTTON} mr-auto min-w-0 gap-2`}
          >
            <span aria-hidden>←</span>
            <span
              lang={language}
              dir="auto"
              className="truncate font-read text-lg font-normal"
            >
              {title}
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setPanel('ask')}
            className={BUTTON}
          >
            Ask
          </button>
          <button
            type="button"
            onClick={() => setPanel('chapters')}
            className={BUTTON}
          >
            Chapters
          </button>
          <button
            type="button"
            onClick={() => setPanel('settings')}
            className={BUTTON}
          >
            <span className="sr-only">Text and light</span>
            <span aria-hidden className="font-read text-xl">
              Aa
            </span>
          </button>
        </div>
      </div>

      <h1 className="sr-only">{title}</h1>
      {part && !isWaiting ? (
        <>
          <div
            ref={text}
            lang={language}
            dir="auto"
            className={styles.text}
            onClick={() => {
              if (!getSelection()?.toString()) setIsReading(!isReading)
            }}
          >
            <Blocks key={part.first} part={part} follow={links} />
          </div>
          <nav
            aria-label="Chapters"
            className="mx-auto -mt-16 flex max-w-180 flex-wrap justify-between gap-3 px-gutter pb-28"
          >
            {previous && (
              <button
                type="button"
                onClick={() => go(previous.first)}
                className="button"
              >
                Previous chapter
              </button>
            )}
            {next && (
              <button
                type="button"
                onClick={() => go(next.first)}
                className="ml-auto button max-w-full button-full"
              >
                <span className="truncate">Next chapter{titleOf(next)}</span>
              </button>
            )}
            {isAtEnd && (
              <p className="w-full pt-6 text-center text-soft">
                This is the end of the book.{' '}
                <Link href={`/book/${id}`} className="link">
                  Find a book like it
                </Link>
              </p>
            )}
            {!next && !isWhole && !problem && (
              <Status>The next chapter is on its way…</Status>
            )}
          </nav>
        </>
      ) : (
        !problem && (
          <Status isAlone>
            {part || isWaiting
              ? 'Turning to your page…'
              : 'Fetching the book. The first time takes a few seconds…'}
          </Status>
        )
      )}
      {problem && (!next || isWaiting) && (
        <Trouble
          problem={problem}
          hasPart={Boolean(part) && !isWaiting}
          original={original}
          onRetry={() => {
            setProblem(null)
            setParts([])
            setShown(0)
            setAttempt(attempt + 1)
          }}
        />
      )}

      {part && (
        <div className={styles.bottom}>
          <div
            className={`${styles.words} flex min-h-10 items-center justify-between gap-3 px-gutter text-small text-soft`}
          >
            {back === null ? (
              <span className="truncate" dir="auto">
                {chapterOf(part, block)}
              </span>
            ) : (
              <button
                type="button"
                onClick={() => {
                  go(back)
                  setBack(null)
                }}
                className="min-h-11 text-ink link"
              >
                Back to where you were
              </button>
            )}
            <span>{share === null ? '' : `${share}%`}</span>
          </div>
          <div
            role="progressbar"
            aria-label="How far you are in the book"
            aria-valuenow={share ?? 0}
            aria-valuemin={0}
            aria-valuemax={100}
            className={styles.line}
          >
            <span style={{ width: `${share ?? 0}%` }} />
          </div>
        </div>
      )}

      {panel === 'ask' && (
        <Panel
          title="Ask this book"
          className={styles.asking}
          onClose={() => {
            setPanel(null)
            setAsked(stopAsking)
          }}
        >
          <AskPanel
            id={id}
            language={language}
            parts={parts}
            place={block}
            isWhole={isWhole}
            asked={asked}
            onAsked={setAsked}
            go={(to) => {
              setBack(block)
              setAsked(stopAsking)
              go(to)
            }}
          />
        </Panel>
      )}
      {panel === 'chapters' && (
        <Panel
          title="Chapters"
          className={styles.side}
          onClose={() => setPanel(null)}
        >
          <Chapters
            parts={parts}
            current={block}
            isWhole={isWhole || problem !== null}
            go={go}
          />
        </Panel>
      )}
      {panel === 'settings' && (
        <Panel
          title="Text and light"
          className={styles.corner}
          onClose={() => setPanel(null)}
        >
          <Settings look={look} />
        </Panel>
      )}
    </div>
  )
}

const headingOf = (part: Part, until = Infinity) =>
  part.blocks.findLast(
    ({ kind }, index) => kind === 'heading' && part.first + index <= until,
  )
const chapterOf = (part: Part, block: number) =>
  plainText(headingOf(part, block)?.runs).replace(/\s+/g, ' ')
function titleOf(part: Part) {
  const [first] = part.blocks
  const words = first?.kind === 'heading' ? plainText(first.runs) : ''
  return words ? `: ${words.replace(/\s+/g, ' ')}` : ''
}

const Status = (props: { isAlone?: boolean; children: ReactNode }) => (
  <p
    role="status"
    className={
      props.isAlone
        ? 'grid min-h-dvh place-items-center px-gutter text-center text-lead text-soft'
        : 'ml-auto py-3 text-soft'
    }
  >
    {props.children}
  </p>
)

const REASONS: Record<Problem, string> = {
  gone: 'We can’t show this book here.',
  busy: 'You opened many books in a short time. Please wait a minute.',
  broken: 'The book didn’t come through.',
}

function Trouble(props: {
  problem: Problem
  hasPart: boolean
  original: string
  onRetry: () => void
}) {
  return (
    <div
      role="alert"
      className={`mx-auto max-w-140 px-gutter ${props.hasPart ? 'pb-32' : 'grid min-h-dvh content-center'}`}
    >
      <p className="text-lead">
        {props.hasPart
          ? 'The rest of the book didn’t come through.'
          : REASONS[props.problem]}{' '}
        You can always read it for free at Project Gutenberg.
      </p>
      <p className="mt-5 flex flex-wrap gap-3">
        <a href={props.original} className="button button-full">
          Read it at Project Gutenberg
        </a>
        {props.problem !== 'gone' && (
          <button type="button" onClick={props.onRetry} className="button">
            Try again
          </button>
        )}
      </p>
    </div>
  )
}
