'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { plainText, type Part } from '@/lib/book-text/format'
import {
  LARGEST,
  SMALLEST,
  SPACINGS,
  THEMES,
  WIDTHS,
  changeLook,
  type Look,
} from '@/lib/reading'
import styles from './reader.module.css'

/** The browser's own dialog: it keeps the focus inside, and Escape closes it. */
export function Panel(props: {
  title: string
  className?: string
  onClose: () => void
  children: ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    element?.querySelector('[aria-current]')?.scrollIntoView({
      block: 'center',
    })
    return () => element?.close()
  }, [])
  return (
    <dialog
      ref={dialog}
      aria-label={props.title}
      className={`${styles.panel} ${props.className}`}
      onClose={props.onClose}
      onClick={(event) => {
        // A press beside the panel lands on the dialog itself.
        if (event.target === dialog.current) dialog.current.close()
      }}
    >
      <div className="p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-read text-2xl">{props.title}</h2>
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            className="min-h-11 px-3 link"
          >
            Close
          </button>
        </div>
        {props.children}
      </div>
    </dialog>
  )
}

export function Chapters(props: {
  parts: Part[]
  current: number // the block on the screen
  isWhole: boolean
  go: (block: number) => void
}) {
  const headings = props.parts.flatMap(({ first, blocks }) =>
    blocks.flatMap((block, index) =>
      block.kind === 'heading'
        ? [
            {
              n: first + index,
              level: block.level ?? 2,
              text: plainText(block.runs).replace(/\s+/g, ' '),
            },
          ]
        : [],
    ),
  )
  const here = headings.findLast(({ n }) => n <= props.current)?.n
  const highest = Math.min(...headings.map(({ level }) => level))
  return (
    <>
      <ul>
        {headings.map(({ n, level, text }) => (
          <li key={n}>
            <button
              type="button"
              dir="auto"
              aria-current={n === here ? 'true' : undefined}
              onClick={() => props.go(n)}
              style={{ paddingInlineStart: `${12 + (level - highest) * 14}px` }}
              className="min-h-11 w-full rounded-lg py-2 pr-3 text-start wrap-anywhere hover:bg-mist aria-[current]:bg-mist aria-[current]:font-semibold"
            >
              {text}
            </button>
          </li>
        ))}
      </ul>
      {headings.length === 0 && (
        <p className="text-soft">This book has no chapters.</p>
      )}
      {!props.isWhole && (
        <p role="status" className="p-3 text-soft">
          More chapters are on their way…
        </p>
      )}
    </>
  )
}

const NAMES = {
  close: 'Close',
  narrow: 'Narrow',
  normal: 'Normal',
  wide: 'Wide',
}
const THEME_NAMES = {
  day: 'Day',
  sepia: 'Sepia',
  evening: 'Evening',
  night: 'Night',
}

export function Settings({ look }: { look: Look }) {
  return (
    <div className="grid gap-5">
      <Choice
        name="Light"
        options={THEMES.map((theme) => [theme, THEME_NAMES[theme]])}
        chosen={look.theme}
        onChoose={(theme) => changeLook({ theme })}
      />
      <label className="block">
        <span className="mb-1.5 block text-small text-soft">Size of text</span>
        <span className="flex items-center gap-3">
          <span aria-hidden className="font-read text-base">
            A
          </span>
          <input
            type="range"
            min={SMALLEST}
            max={LARGEST}
            step={2}
            value={look.size}
            aria-valuetext={`${look.size} of ${LARGEST}`}
            onChange={(event) =>
              changeLook({ size: Number(event.target.value) })
            }
            className="h-11 flex-1 accent-(--accent)"
          />
          <span aria-hidden className="font-read text-3xl">
            A
          </span>
        </span>
      </label>
      <Choice
        name="Space between lines"
        options={SPACINGS.map((spacing) => [spacing, NAMES[spacing]])}
        chosen={look.spacing}
        onChoose={(spacing) => changeLook({ spacing })}
      />
      <Choice
        name="Width of lines"
        options={WIDTHS.map((width) => [width, NAMES[width]])}
        chosen={look.width}
        onChoose={(width) => changeLook({ width })}
      />
    </div>
  )
}

function Choice<Value extends string>(props: {
  name: string
  options: [Value, string][]
  chosen: Value | null
  onChoose: (value: Value) => void
}) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-small text-soft">{props.name}</legend>
      <div className={styles.choices}>
        {props.options.map(([value, words]) => (
          <label key={value} className={styles.choice}>
            <input
              type="radio"
              name={props.name}
              checked={props.chosen === value}
              onChange={() => props.onChoose(value)}
            />
            {words}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
