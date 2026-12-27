import type { Metadata } from 'next'
import Link from 'next/link'
import { connection } from 'next/server'
import { Suspense } from 'react'
import {
  PAGE_SIZE,
  languageName,
  parseSearch,
  readGenres,
  readStats,
  searchBooks,
  searchLink,
  type Search,
} from '@/lib/catalogue'

export const metadata: Metadata = { title: 'Catalogue · Quiet Place' }

const number = new Intl.NumberFormat('en')

export default function CataloguePage({
  searchParams,
}: PageProps<'/catalogue'>) {
  return (
    <main className="mx-auto max-w-5xl px-6 py-12 sm:px-10">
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
  const loaded = await Promise.all([readStats(), readGenres()]).catch(
    () => null,
  )
  if (!loaded) {
    return <p className="mt-10">The database is not answering right now.</p>
  }

  const [stats, genres] = loaded
  if (!stats) {
    return <p className="mt-10">The catalogue has not been loaded yet.</p>
  }

  const { counts } = stats
  const genreNames = new Map(genres.map((genre) => [genre.id, genre.name]))
  const languages = Object.entries(counts.languages)
  return (
    <>
      <p className="mt-4 max-w-[60ch] text-lg text-muted">
        {number.format(counts.books)} books from Project Gutenberg.{' '}
        {number.format(counts.host_status.eligible ?? 0)} may be hosted here
        later, and {number.format(counts.host_status.link_only ?? 0)} will only
        link to Gutenberg.
      </p>

      <SearchForm
        search={search}
        genres={genres.map(({ id, name }) => [id, name])}
        languages={languages.map(([code]) => [code, languageName(code)])}
      />
      {search.query && (
        <Suspense
          key={searchLink(search, search.page)}
          fallback={<p className="mt-8 text-muted">Searching…</p>}
        >
          <Results search={search} genreNames={genreNames} />
        </Suspense>
      )}

      <div className="mt-16 grid gap-12 sm:grid-cols-2">
        <CountTable
          title="Books per genre"
          note="A book can be in several genres."
          rows={Object.entries(counts.genres).map(([id, count]) => [
            genreNames.get(id) ?? id,
            count,
          ])}
        />
        <CountTable
          title="Books per language"
          rows={languages.map(([code, count]) => [languageName(code), count])}
        />
      </div>
    </>
  )
}

type Option = [value: string, label: string]

function SearchForm(props: {
  search: Search
  genres: Option[]
  languages: Option[]
}) {
  const { search, genres, languages } = props
  const box = 'rounded border border-muted/50 bg-transparent px-3 py-2'
  return (
    <form
      action="/catalogue"
      role="search"
      // A new key resets the fields when the address changes.
      key={searchLink(search, 1)}
      className="mt-10 flex flex-wrap items-center gap-3"
    >
      <input
        type="search"
        name="q"
        required
        minLength={2}
        maxLength={100}
        defaultValue={search.query}
        aria-label="Title, author or subject"
        placeholder="Title, author or subject"
        className={`${box} min-w-0 flex-[1_1_16rem]`}
      />
      <Select
        name="genre"
        label="Any genre"
        value={search.genre}
        options={genres}
      />
      <Select
        name="language"
        label="Any language"
        value={search.language}
        options={languages}
      />
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          name="readable"
          value="yes"
          defaultChecked={search.readable}
        />
        Readable in Quiet Place
      </label>
      <button className="rounded bg-ink px-4 py-2 text-paper">Search</button>
    </form>
  )
}

function Select(props: {
  name: string
  label: string
  value: string
  options: Option[]
}) {
  return (
    <select
      name={props.name}
      aria-label={props.label}
      defaultValue={props.value}
      className="max-w-48 rounded border border-muted/50 bg-paper px-3 py-2"
    >
      <option value="">{props.label}</option>
      {props.options.map(([value, label]) => (
        <option key={value} value={value}>
          {label}
        </option>
      ))}
    </select>
  )
}

async function Results(props: {
  search: Search
  genreNames: Map<string, string>
}) {
  const { search, genreNames } = props
  const books = await searchBooks(search).catch(() => null)
  if (!books) return <p className="mt-8">The search did not work. Try again.</p>
  if (books.length === 0) {
    return (
      <p className="mt-8">
        {search.readable
          ? 'No books can be read here yet. Untick “Readable in Quiet Place” to search the whole catalogue.'
          : `No books found for “${search.query}”.`}
      </p>
    )
  }

  return (
    <section className="mt-8" aria-label="Search results">
      <ol className="divide-y divide-muted/30">
        {books.map((book) => (
          <li key={book.id} className="py-3">
            <a
              href={`https://www.gutenberg.org/ebooks/${book.id}`}
              className="text-lg underline-offset-4 hover:underline"
            >
              {book.title}
            </a>
            <p className="text-sm text-muted">
              {[
                book.authors.join(', '),
                genreNames.get(book.primary_genre ?? ''),
                languageName(book.language),
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </li>
        ))}
      </ol>
      <nav className="mt-6 flex gap-6" aria-label="More results">
        {search.page > 1 && (
          <Link href={searchLink(search, search.page - 1)}>Previous 20</Link>
        )}
        {books.length === PAGE_SIZE && (
          <Link href={searchLink(search, search.page + 1)}>Next 20</Link>
        )}
      </nav>
    </section>
  )
}

function CountTable(props: {
  title: string
  note?: string
  rows: [name: string, count: number][]
}) {
  return (
    <section>
      <h2 className="text-2xl">{props.title}</h2>
      {props.note && <p className="text-sm text-muted">{props.note}</p>}
      <table className="mt-4 w-full">
        <tbody>
          {props.rows.map(([name, count]) => (
            <tr key={name} className="border-t border-muted/30">
              <th scope="row" className="py-1.5 text-left font-normal">
                {name}
              </th>
              <td className="py-1.5 text-right tabular-nums">
                {number.format(count)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
