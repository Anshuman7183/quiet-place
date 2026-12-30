'use client'

import type { Genre, SearchAnswer } from '@quiet-place/shared'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  useEffect,
  useOptimistic,
  useRef,
  useTransition,
  type ReactNode,
} from 'react'
import {
  EASE,
  LIVED,
  PLACES,
  PRINTED,
  SORTS,
  browseLink,
  parseSearch,
  type Search,
} from '@/lib/browse'
import { count } from '@/lib/names'
import { StillLooking } from '../still-looking'
import styles from './browse.module.css'

type Counts = SearchAnswer['counts']
type Props = {
  search: Search
  counts: Counts
  genres: Genre[]
  // From the server, because browsers can use slightly different names.
  languageNames: Record<string, string>
  children: ReactNode // the books
}

// The filters that can have several options. An option counts if any is chosen.
const GROUPS = [
  { name: 'lived', title: 'When the writer lived', options: LIVED },
  {
    name: 'printed',
    title: 'When this copy was printed',
    note: 'Known for scans at the Internet Archive.',
    options: PRINTED,
  },
  { name: 'places', title: 'Where to read it', options: PLACES },
  {
    name: 'ease',
    title: 'Reading ease',
    note: 'Known for books from Project Gutenberg.',
    options: EASE,
  },
] as const

const FIELD =
  'min-h-12 rounded-xl border border-edge bg-page px-3.5 max-w-full text-base'

/**
 * The search field and all filters. Every choice becomes a new address, and the
 * server sends the books for it. So links, reloading and the back button work.
 */
export function Browse(props: Props) {
  const { search, counts, genres, languageNames, children } = props
  const router = useRouter()
  const [isWaiting, startWaiting] = useTransition()
  // Shows a new tick at once, although the books come a moment later.
  const [shown, setShown] = useOptimistic(search)

  const change = (changes: Partial<Search>) =>
    startWaiting(() => {
      setShown({ ...shown, ...changes })
      router.push(browseLink(shown, changes), { scroll: false })
    })

  const languages = Object.entries(counts.languages ?? {}).sort(
    ([, a], [, b]) => b - a,
  )
  const language = shown.languages[0] ?? ''
  if (language && !counts.languages?.[language]) languages.push([language, 0])

  return (
    <>
      <form
        action="/browse"
        role="search"
        onSubmit={(event) => {
          event.preventDefault()
          const words = new FormData(event.currentTarget).get('q')
          change({ query: String(words).trim().slice(0, 100) })
        }}
      >
        <div className="mt-6.5 mb-3 flex flex-wrap gap-2.5">
          <div className="flex flex-[1_1_260px] rounded-xl border border-edge outline-offset-3 focus-within:outline-3 focus-within:outline-accent">
            <input
              // A new key brings the words of the new address into the field.
              key={search.query}
              type="search"
              name="q"
              maxLength={100}
              defaultValue={search.query}
              placeholder="Title, author or subject"
              aria-label="Search"
              className="min-h-11.5 w-0 flex-1 bg-transparent px-3.5 outline-none placeholder:text-soft"
            />
            <button className="px-4 font-medium" aria-label="Search">
              <svg
                viewBox="0 0 20 20"
                aria-hidden
                className="size-5 fill-none stroke-current stroke-2 [stroke-linecap:round]"
              >
                <path d="M13 8.5a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM12 12l5 5" />
              </svg>
            </button>
          </div>
          <select
            name="language"
            aria-label="Language"
            value={language}
            onChange={({ target }) =>
              change({ languages: target.value ? [target.value] : [] })
            }
            className={`${FIELD} max-[800px]:flex-[1_1_140px]`}
          >
            <option value="">Any language</option>
            {languages.map(([code, books]) => (
              <option key={code} value={code}>
                {languageNames[code] ?? code} ({count(books)})
              </option>
            ))}
          </select>
          <select
            name="sort"
            aria-label="Sort"
            value={shown.sort}
            onChange={({ target }) =>
              change({ sort: target.value as Search['sort'] })
            }
            className={`${FIELD} max-[800px]:flex-[1_1_140px]`}
          >
            {Object.entries(SORTS)
              // Without words nothing can match better than anything else.
              .filter(([value]) => value !== 'best' || shown.query)
              .map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
          </select>
          <ViewSwitch shown={shown} change={change} />
        </div>

        <GenreRow
          shown={shown}
          counts={counts.genres ?? {}}
          genres={genres}
          change={change}
        />

        <details className="mb-3.5 rounded-[14px] border border-line">
          <summary className="min-h-11.5 px-4 py-3 font-medium">
            More filters
            <Chosen shown={shown} />
          </summary>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,230px),1fr))] gap-x-8 gap-y-5.5 px-4 pt-1.5 pb-5">
            {GROUPS.map((group) => (
              <Group key={group.name} title={group.title}>
                {Object.entries(group.options).map(([value, label]) => {
                  const chosen = shown[group.name]
                  return (
                    <Tick
                      key={value}
                      label={label}
                      books={counts[group.name]?.[value]}
                      isOn={chosen.includes(value)}
                      onChange={(isOn) =>
                        change({
                          [group.name]: isOn
                            ? [...chosen, value]
                            : chosen.filter((other) => other !== value),
                        })
                      }
                    />
                  )
                })}
                {'note' in group && (
                  <p className="text-small text-soft">{group.note}</p>
                )}
              </Group>
            ))}
            <Group title="Only show">
              <Tick
                label="Books with a summary"
                books={counts.extras?.summary}
                isOn={shown.summary}
                onChange={(summary) => change({ summary })}
              />
              <Tick
                label="Famous books"
                books={counts.extras?.famous}
                isOn={shown.famous}
                onChange={(famous) => change({ famous })}
              />
            </Group>
            <Group title="Usually hidden">
              <Tick
                label="Show adult books"
                books={counts.extras?.adult}
                isOn={shown.adult}
                onChange={(adult) => change({ adult })}
              />
            </Group>
          </div>
        </details>
      </form>

      <ChosenFilters
        shown={shown}
        genres={genres}
        languageNames={languageNames}
        change={change}
      />
      <div
        className={`${styles.results} ${isWaiting ? styles.isWaiting : ''}`}
        aria-busy={isWaiting}
      >
        {children}
      </div>
      <div role="status">{isWaiting && <StillLooking />}</div>
    </>
  )
}

type Change = (changes: Partial<Search>) => void

function ViewSwitch({ shown, change }: { shown: Search; change: Change }) {
  return (
    <div
      role="group"
      aria-label="View"
      className="flex overflow-hidden rounded-xl border border-edge"
    >
      {(['covers', 'shelf'] as const).map((view) => (
        <button
          key={view}
          type="button"
          aria-pressed={shown.view === view}
          onClick={() => change({ view })}
          className="min-h-11.5 px-4 capitalize -outline-offset-3 aria-pressed:bg-ink aria-pressed:text-page"
        >
          {view}
        </button>
      ))}
    </div>
  )
}

/** All genres in one row that scrolls sideways. */
function GenreRow(props: {
  shown: Search
  counts: Record<string, number>
  genres: Genre[]
  change: Change
}) {
  const { shown, counts, genres, change } = props
  const row = useRef<HTMLUListElement>(null)
  const chosen = shown.genres.join()
  useEffect(() => {
    const list = row.current
    const pill = list?.querySelector<HTMLElement>('[aria-current]')
    if (list && pill)
      list.scrollLeft =
        pill.offsetLeft - (list.clientWidth - pill.offsetWidth) / 2
  }, [chosen])
  return (
    <nav aria-label="Genres">
      <ul
        ref={row}
        className="relative -mx-1 flex gap-2 overflow-x-auto px-1 pt-1.5 pb-4.5"
      >
        <Pill
          isOn={shown.genres.length === 0}
          address={browseLink(shown, { genres: [] })}
          onChoose={() => change({ genres: [] })}
        >
          All genres
        </Pill>
        {genres.map(({ id, name }) => {
          const isOn = shown.genres.includes(id)
          const chosen = { genres: isOn ? [] : [id] }
          return (
            <Pill
              key={id}
              isOn={isOn}
              books={counts[id] ?? 0}
              address={browseLink(shown, chosen)}
              onChoose={() => change(chosen)}
            >
              {name}
            </Pill>
          )
        })}
      </ul>
    </nav>
  )
}

function Pill(props: {
  isOn: boolean
  address: string
  onChoose: () => void
  books?: number
  children: ReactNode
}) {
  const { isOn, address, onChoose, books, children } = props
  const look =
    'inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full border px-4'
  if (books === 0 && !isOn)
    return (
      <li className={`${look} flex-none border-dashed border-line text-soft`}>
        {children} <small className="text-small">0</small>
      </li>
    )
  return (
    <li className="flex-none">
      <ChangeLink
        address={address}
        onChoose={onChoose}
        aria-current={isOn || undefined}
        className={`${look} ${isOn ? 'border-ink bg-ink text-page' : 'border-line hover:border-edge'}`}
      >
        {children}
        {books !== undefined && (
          <small className={`text-small ${isOn ? '' : 'text-soft'}`}>
            {count(books)}
          </small>
        )}
      </ChangeLink>
    </li>
  )
}

/** A real link, so it opens in a new tab too. A normal click shows the change at
 * once, like the other filters, and tells the visitor if it takes long. */
function ChangeLink(props: {
  address: string
  onChoose: () => void
  className: string
  children: ReactNode
  'aria-current'?: true
}) {
  const { address, onChoose, ...others } = props
  return (
    <Link
      {...others}
      href={address}
      scroll={false}
      onNavigate={(event) => {
        event.preventDefault()
        onChoose()
      }}
    />
  )
}

const Group = (props: { title: string; children: ReactNode }) => (
  <fieldset className="min-w-0">
    <legend className="mb-1.5 font-read text-[19px] leading-snug">
      {props.title}
    </legend>
    {props.children}
  </fieldset>
)

/** One option with its number of books. Without books it is grey. */
function Tick(props: {
  label: string
  books?: number
  isOn: boolean
  onChange: (isOn: boolean) => void
}) {
  const { label, books = 0, isOn } = props
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-2.5 has-disabled:cursor-default has-disabled:text-soft/70">
      <input
        type="checkbox"
        checked={isOn}
        disabled={books === 0 && !isOn}
        onChange={({ target }) => props.onChange(target.checked)}
        className="size-4.5 accent-ink"
      />
      {label}
      <small className="ml-auto text-small text-soft tabular-nums">
        {count(books)}
      </small>
    </label>
  )
}

type ChosenProps = Pick<Props, 'genres' | 'languageNames'> & { shown: Search }

/** Every filter that is on, with its name and the changes that take it away. */
function filtersOf(props: ChosenProps) {
  const { shown, genres, languageNames } = props
  const without = (list: string[], value: string) =>
    list.filter((other) => other !== value)
  const named = (options: Record<string, string>, value: string) =>
    options[value] ?? value
  const on: [name: string, changes: Partial<Search>][] = []
  if (shown.query) on.push([`“${shown.query}”`, { query: '' }])
  for (const id of shown.genres)
    on.push([
      genres.find((genre) => genre.id === id)?.name ?? id,
      { genres: without(shown.genres, id) },
    ])
  for (const code of shown.languages)
    on.push([
      languageNames[code] ?? code,
      { languages: without(shown.languages, code) },
    ])
  for (const { name, title, options } of GROUPS)
    for (const value of shown[name])
      on.push([
        name === 'places' || name === 'ease'
          ? named(options, value)
          : `${title}: ${named(options, value)}`,
        { [name]: without(shown[name], value) },
      ])
  if (shown.summary) on.push(['Books with a summary', { summary: false }])
  if (shown.famous) on.push(['Famous books', { famous: false }])
  if (shown.adult) on.push(['Adult books too', { adult: false }])
  return on
}

function Chosen({ shown }: { shown: Search }) {
  const { lived, printed, places, ease, summary, famous, adult } = shown
  const chosen =
    [lived, printed, places, ease].flat().length +
    Number(summary) +
    Number(famous) +
    Number(adult)
  return chosen > 0 ? <span className="ml-2">({chosen})</span> : null
}

function ChosenFilters(props: ChosenProps & { change: Change }) {
  const filters = filtersOf(props)
  if (filters.length === 0) return null
  return (
    <ul aria-label="Chosen filters" className="mb-2.5 flex flex-wrap gap-2">
      {filters.map(([name, changes]) => (
        <li key={name}>
          <ChangeLink
            address={browseLink(props.shown, changes)}
            onChoose={() => props.change(changes)}
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-mist px-3.5 hover:bg-line"
          >
            <span className="sr-only">Remove filter</span>
            {name}
            <span aria-hidden>×</span>
          </ChangeLink>
        </li>
      ))}
      <li>
        <ChangeLink
          address="/browse"
          onChoose={() => props.change(parseSearch({}))}
          className="inline-flex min-h-11 items-center px-3.5 link"
        >
          Clear all
        </ChangeLink>
      </li>
    </ul>
  )
}
