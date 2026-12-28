import type { SearchAnswer, SearchResult } from '@quiet-place/shared'
import type { Metadata } from 'next'
import Link from 'next/link'
import { connection } from 'next/server'
import { Suspense } from 'react'
import {
  EASE,
  LIVED,
  PLACES,
  PRINTED,
  SORTS,
  hasNextPage,
  languageName,
  parseSearch,
  readGenres,
  readStats,
  readingPlace,
  searchCatalogue,
  searchLink,
  type Search,
} from '@/lib/catalogue'

export const metadata: Metadata = { title: 'Catalogue · Quiet Place' }

const number = new Intl.NumberFormat('en')

export default function CataloguePage({
  searchParams,
}: PageProps<'/catalogue'>) {
  return (
    <main className="mx-auto max-w-6xl px-6 py-12 sm:px-10">
      <Link href="/" className="text-muted hover:text-ink">
        Quiet Place
      </Link>
      <h1 className="mt-2 text-5xl font-light tracking-tight">Catalogue</h1>
      <Suspense fallback={<p className="mt-10 text-muted">Loading…</p>}>
        <Catalogue params={searchParams} />
      </Suspense>
    </main>
  )
}

async function Catalogue({
  params,
}: {
  params: PageProps<'/catalogue'>['searchParams']
}) {
  await connection()
  const search = parseSearch(await params)
  const loaded = await Promise.all([
    readStats(),
    readGenres(),
    searchCatalogue(search),
  ]).catch(() => null)
  if (!loaded) {
    return (
      <p className="mt-10">
        The database is not answering right now. Try again in a minute.
      </p>
    )
  }
  const [stats, genres, answer] = loaded
  if (!stats || !answer) {
    return <p className="mt-10">The catalogue has not been loaded yet.</p>
  }

  const genreNames = Object.fromEntries(
    genres.map(({ id, name }) => [id, name]),
  )
  return (
    <>
      <p className="mt-4 max-w-[60ch] text-lg text-muted">
        {number.format(stats.counts.books)} books that are free to read: books
        from Project Gutenberg, and scans of old books at the Internet Archive.
      </p>
      <div className="mt-10 grid items-start gap-x-12 gap-y-8 lg:grid-cols-[18rem_1fr]">
        <SearchForm search={search} answer={answer} genreNames={genreNames} />
        <Results search={search} answer={answer} genreNames={genreNames} />
      </div>
      <p className="mt-16 text-muted">
        Looking for comics?{' '}
        <Link href="/free-comics" className="underline underline-offset-4">
          More free comics on other sites
        </Link>
      </p>
    </>
  )
}

type Names = Record<string, string>

function SearchForm(props: {
  search: Search
  answer: SearchAnswer
  genreNames: Names
}) {
  const { search, genreNames } = props
  const { counts } = props.answer
  // Languages in use, the biggest first. A chosen one stays, even with no books.
  const languages = Object.entries(counts.languages ?? {})
    .sort(([, a], [, b]) => b - a)
    .map(([code]) => code)
  const languageNames = Object.fromEntries(
    [...new Set([...languages, ...search.languages])].map((code) => [
      code,
      languageName(code),
    ]),
  )
  const box = 'w-full rounded border border-muted/50 bg-paper px-3 py-2'
  return (
    <form
      action="/catalogue"
      role="search"
      // A new key resets the fields when the address changes.
      key={searchLink(search, 1)}
      className="flex flex-col gap-3"
    >
      <input
        type="search"
        name="q"
        maxLength={100}
        defaultValue={search.query}
        aria-label="Title, author or subject"
        placeholder="Title, author or subject"
        className={box}
      />
      <label className="flex items-center gap-3">
        <span className="shrink-0">Sort by</span>
        <select name="sort" defaultValue={search.sort} className={box}>
          {Object.entries(SORTS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <div className="border-b border-muted/30">
        <Filter
          title="Genre"
          name="genre"
          options={genreNames}
          chosen={search.genres}
          counts={counts.genres}
        />
        <Filter
          title="Language"
          name="language"
          options={languageNames}
          chosen={search.languages}
          counts={counts.languages}
        />
        <Filter
          title="When the writer lived"
          name="lived"
          options={LIVED}
          chosen={search.lived}
          counts={counts.lived}
        />
        <Filter
          title="When this copy was printed"
          note="Only known for scans at the Internet Archive."
          name="printed"
          options={PRINTED}
          chosen={search.printed}
          counts={counts.printed}
        />
        <Filter
          title="Where to read it"
          name="place"
          options={PLACES}
          chosen={search.places}
          counts={counts.places}
        />
        <Filter
          title="Reading ease"
          note="Only known for books from Project Gutenberg."
          name="ease"
          options={EASE}
          chosen={search.ease}
          counts={counts.ease}
        />
      </div>
      <Checkbox
        name="summary"
        value="yes"
        label="Has a summary"
        checked={search.summary}
        count={counts.extras?.summary}
      />
      <Checkbox
        name="famous"
        value="yes"
        label="Famous books only"
        checked={search.famous}
        count={counts.extras?.famous}
      />
      <div className="mt-2 flex items-center gap-5">
        <button className="rounded bg-ink px-4 py-2 text-paper">
          Show books
        </button>
        <Link href="/catalogue" className="text-muted hover:text-ink">
          Clear all
        </Link>
      </div>
    </form>
  )
}

function Filter(props: {
  title: string
  note?: string
  name: string
  options: Names
  chosen: string[]
  counts?: Record<string, number>
}) {
  const { chosen, options } = props
  return (
    <details className="border-t border-muted/30 py-2.5">
      <summary className="cursor-pointer">
        {props.title}
        {chosen.length > 0 && (
          <span className="text-leaf">
            : {chosen.map((value) => options[value] ?? value).join(', ')}
          </span>
        )}
      </summary>
      <fieldset className="mt-2 flex max-h-80 flex-col gap-1 overflow-y-auto pr-2">
        <legend className="sr-only">{props.title}</legend>
        {props.note && <p className="text-sm text-muted">{props.note}</p>}
        {Object.entries(options).map(([value, label]) => (
          <Checkbox
            key={value}
            name={props.name}
            value={value}
            label={label}
            checked={chosen.includes(value)}
            count={props.counts?.[value]}
          />
        ))}
      </fieldset>
    </details>
  )
}

/** One option with its number of books. Without books it is grey, unless it is chosen. */
function Checkbox(props: {
  name: string
  value: string
  label: string
  checked: boolean
  count?: number
}) {
  const { count = 0, checked } = props
  return (
    <label className="flex items-baseline gap-2 has-disabled:text-muted/60">
      <input
        type="checkbox"
        name={props.name}
        value={props.value}
        defaultChecked={checked}
        disabled={count === 0 && !checked}
      />
      <span className="flex-1">{props.label}</span>
      <span className="text-sm text-muted tabular-nums">
        {number.format(count)}
      </span>
    </label>
  )
}

function Results(props: {
  search: Search
  answer: SearchAnswer
  genreNames: Names
}) {
  const { search, answer, genreNames } = props
  const { books, total, similar } = answer
  if (total === 0) return <NothingFound search={search} />
  if (books.length === 0) {
    return (
      <p>
        There are no more books.{' '}
        <Link href={searchLink(search, 1)} className="underline">
          Back to the first page
        </Link>
      </p>
    )
  }

  // Exact matches come first, then books with nearly the same words.
  const exact = books.filter((book) => !book.is_similar)
  const nearly = books.filter((book) => book.is_similar)
  const nothingExact = similar === total
  return (
    <section aria-label="Books">
      {nothingExact ? (
        <>
          <h2 className="text-2xl">No exact match. Did you mean:</h2>
          <OnlyFreeBooks />
        </>
      ) : (
        <h2 className="text-2xl">
          {number.format(total - similar)}{' '}
          {total - similar === 1 ? 'book' : 'books'}
        </h2>
      )}
      <BookList books={exact} genreNames={genreNames} />
      {!nothingExact && nearly.length > 0 && (
        <h3 className="mt-8 text-xl">Books with a similar word</h3>
      )}
      <BookList books={nearly} genreNames={genreNames} />
      <nav className="mt-6 flex gap-6" aria-label="More books">
        {search.page > 1 && (
          <Link href={searchLink(search, search.page - 1)}>Previous 20</Link>
        )}
        {hasNextPage(search, total) && (
          <Link href={searchLink(search, search.page + 1)}>Next 20</Link>
        )}
      </nav>
    </section>
  )
}

function NothingFound({ search }: { search: Search }) {
  const hasFilters =
    searchLink({ ...search, query: '', sort: 'best' }, 1) !== '/catalogue?'
  return (
    <section aria-label="Books">
      <h2 className="text-2xl">
        {search.query
          ? `No books found for “${search.query}”.`
          : 'No books fit these filters.'}
      </h2>
      {hasFilters && <p className="mt-2">Try it with fewer filters.</p>}
      {search.query && <OnlyFreeBooks />}
    </section>
  )
}

function OnlyFreeBooks() {
  return (
    <p className="mt-2 max-w-[60ch] text-muted">
      We only have books that are free to read. Many well-known books are still
      under copyright, so you won’t find them here.
    </p>
  )
}

function BookList(props: { books: SearchResult[]; genreNames: Names }) {
  if (props.books.length === 0) return null
  return (
    <ol className="mt-3 divide-y divide-muted/30">
      {props.books.map((book) => (
        <li key={book.id} className="py-3">
          <Link
            href={`/book/${book.id}`}
            prefetch={false}
            className="text-lg underline-offset-4 hover:underline"
          >
            {book.title}
          </Link>
          <p className="text-sm text-muted">
            {[
              book.authors.join(', '),
              props.genreNames[book.primary_genre ?? ''],
              languageName(book.language),
              book.print_year && `printed in ${book.print_year}`,
              readingPlace(book).name,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </li>
      ))}
    </ol>
  )
}
