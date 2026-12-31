import type { Genre, SearchAnswer } from '@quiet-place/shared'
import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense, type ReactNode } from 'react'
import { BookCard, type ListedBook } from '@/components/book-card'
import { Browse } from '@/components/browse'
import { BooksThatFit } from '@/components/books-that-fit'
import { BooksOnShelf } from '@/components/shelf'
import { FindInShops } from '@/components/shops'
import { StillLooking } from '@/components/still-looking'
import { StillLookingInLink } from '@/components/still-looking/in-link'
import { shelfBooks } from '@/components/shelf/shelf-books'
import { browseLink, pageCount, parseSearch, type Search } from '@/lib/browse'
import { readGenres, readSummaries, searchCatalogue } from '@/lib/catalogue'
import { count, languageName } from '@/lib/names'

export const metadata: Metadata = { title: 'Browse · Quiet Place' }

export default function BrowsePage({ searchParams }: PageProps<'/browse'>) {
  return (
    <main className="frame pt-11 pb-band">
      <Suspense fallback={<Waiting />}>
        <Results params={searchParams} />
      </Suspense>
    </main>
  )
}

async function Results(props: {
  params: PageProps<'/browse'>['searchParams']
}) {
  const search = parseSearch(await props.params)
  const loaded = await Promise.all([
    readGenres(),
    searchCatalogue(search),
  ]).catch(() => null)
  const [genres, answer] = loaded ?? []
  if (!genres || !answer) return <NoAnswer again={browseLink(search, search)} />
  const languages = [
    ...Object.keys(answer.counts.languages ?? {}),
    ...search.languages,
  ].map((code) => [code, languageName(code)] as const)
  return (
    <>
      <h1 className="text-title">{titleOf(search, genres)}</h1>
      <Browse
        search={search}
        counts={answer.counts}
        genres={genres}
        languageNames={Object.fromEntries(languages)}
      >
        <Books search={search} answer={answer} />
      </Browse>
    </>
  )
}

function titleOf(search: Search, genres: Genre[]): string {
  const [genre, language] = [search.genres, search.languages].map((list) =>
    list.length === 1 ? list[0] : undefined,
  )
  const name = genres.find(({ id }) => id === genre)?.name
  if (name) return language ? `${name} in ${languageName(language)}` : name
  if (language) return `Books in ${languageName(language)}`
  return search.famous ? 'Famous books' : 'Browse'
}

async function Books(props: { search: Search; answer: SearchAnswer }) {
  const { search, answer } = props
  const { books, total, similar, spare } = answer
  const thatFit = isDescription(search) && (
    <BooksThatFit
      key={search.query}
      words={search.query}
      shown={books.map(({ id }) => id)}
    />
  )
  if (total === 0) return <NothingFound search={search} thatFit={thatFit} />
  // Exact matches come first, then books with nearly the same words.
  const exact = books.filter((book) => !book.is_similar)
  const nearly = books.filter((book) => book.is_similar)
  const exactTotal = total - similar
  return (
    <section aria-label="Books">
      <p role="status" className="text-soft">
        {exactTotal > 0
          ? `${count(exactTotal)} ${exactTotal === 1 ? 'book' : 'books'}`
          : 'No exact match. Did you mean:'}
        {exactTotal > 0 &&
          spare > 0 &&
          '. Editions of the same book share one card.'}
      </p>
      <BookList search={search} books={exact} />
      {exactTotal > 0 && nearly.length > 0 && (
        <h2 className="mt-12 font-read text-2xl font-light">
          Books with a similar word
        </h2>
      )}
      <BookList search={search} books={nearly} />
      {exactTotal === 0 && <NotFree search={search} />}
      <Pages search={search} total={total - spare} />
      {thatFit}
    </section>
  )
}

async function BookList(props: { search: Search; books: ListedBook[] }) {
  const { search, books } = props
  if (books.length === 0) return null
  if (search.view === 'shelf') {
    const summaries = await readSummaries(books.map(({ id }) => id))
    return (
      <BooksOnShelf
        // A new shelf for new books, so nothing stays taken out.
        key={browseLink(search, search)}
        books={shelfBooks(books, summaries)}
        hasRows
      />
    )
  }
  return (
    // 20 books at a time, so every row is full.
    <ul className="mt-5 grid grid-cols-2 gap-x-[clamp(16px,2.4vw,32px)] gap-y-9 sm:grid-cols-4 lg:grid-cols-5">
      {books.map((book) => (
        <li key={book.id}>
          <BookCard book={book} />
        </li>
      ))}
    </ul>
  )
}

function Pages({ search, total }: { search: Search; total: number }) {
  const last = pageCount(search, total)
  if (last <= 1) return null
  const { page } = search
  const link = (to: number, words: string) => (
    <Link href={browseLink(search, { page: to })} className="button">
      {words}
      <StillLookingInLink />
    </Link>
  )
  return (
    <nav
      aria-label="Pages"
      className="mt-12 flex flex-wrap items-center gap-x-5 gap-y-3"
    >
      {page > 1 && link(page - 1, 'Previous')}
      <span className="text-soft">
        Page {count(page)} of {count(last)}
      </span>
      {page < last && link(page + 1, 'Next')}
    </nav>
  )
}

function NothingFound(props: { search: Search; thatFit: ReactNode }) {
  const { search, thatFit } = props
  return (
    <section aria-label="Books" className="py-11">
      <p role="status" className="font-read text-2xl leading-snug font-light">
        {search.query
          ? `We found no book for “${search.query}”.`
          : 'No book fits all these filters.'}
      </p>
      {hasFilters(search) && (
        <p className="mt-3 max-w-[60ch] text-soft">
          Take one of the filters away to see more.
        </p>
      )}
      {thatFit}
      <NotFree search={search} />
      <p className="mt-6 flex flex-wrap gap-3">
        {hasFilters(search) && search.query && (
          <Link href={onlyWords(search)} className="button">
            Search without filters
          </Link>
        )}
        <Link href="/browse" className="button">
          See all books
        </Link>
      </p>
    </section>
  )
}

/** One or two words are a title or a name, and the normal search knows those best. */
const isDescription = (search: Search) =>
  search.query.split(/\s+/).length >= 3 &&
  search.page === 1 &&
  !hasFilters(search)

const onlyWords = ({ query }: Search) => browseLink(parseSearch({}), { query })
const hasFilters = (search: Search) =>
  browseLink(search, { sort: 'best', view: 'covers' }) !== onlyWords(search)

/** With filters, the book may be here and only be filtered away. */
const NotFree = ({ search }: { search: Search }) =>
  search.query.length > 1 &&
  !hasFilters(search) && (
    <FindInShops
      key={search.query}
      words={search.query}
      hasPrices={Boolean(process.env.GOOGLE_BOOKS_API_KEY)}
    />
  )

function NoAnswer({ again }: { again: string }) {
  return (
    <>
      <h1 className="text-title">Browse</h1>
      <p className="mt-6 max-w-[50ch] text-lead">
        The catalogue is not answering right now. It is usually back within a
        minute.
      </p>
      <p className="mt-6 flex flex-wrap gap-3">
        {/* A normal link, because it must really ask again. */}
        <a href={again} className="button button-full">
          Try again
        </a>
        <Link href="/status" className="button">
          See the status
        </Link>
      </p>
    </>
  )
}

/** Grey books, until the real ones are here. */
function Waiting() {
  return (
    <div role="status">
      <h1 className="text-title">Browse</h1>
      <StillLooking />
      <div aria-hidden className="mt-6.5 h-12 rounded-xl bg-mist" />
      <div aria-hidden className="mt-4.5 h-11 rounded-full bg-mist" />
      <div aria-hidden className="mt-9 h-12 rounded-[14px] bg-mist" />
      <div
        aria-hidden
        className="mt-14 grid grid-cols-2 gap-x-[clamp(16px,2.4vw,32px)] gap-y-9 sm:grid-cols-4 lg:grid-cols-5"
      >
        {Array.from({ length: 10 }, (_, index) => (
          <div key={index} className="pb-16">
            <div className="aspect-2/3 rounded-[2px_5px_5px_2px] bg-mist" />
          </div>
        ))}
      </div>
    </div>
  )
}
