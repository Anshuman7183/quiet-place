import type { BookPage } from '@quiet-place/shared'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense, cache } from 'react'
import {
  languageName,
  lifeYears,
  readBook,
  readGenres,
  readingPlace,
} from '@/lib/catalogue'

// The title and the page both need the book. This asks the database once.
const book = cache(readBook)

export async function generateMetadata({
  params,
}: PageProps<'/book/[id]'>): Promise<Metadata> {
  const found = await book((await params).id).catch(() => null)
  return { title: `${found?.title ?? 'Book'} · Quiet Place` }
}

export default function BookPageRoute({ params }: PageProps<'/book/[id]'>) {
  return (
    <main className="mx-auto max-w-3xl px-6 py-12 sm:px-10">
      <Link href="/catalogue" className="text-muted hover:text-ink">
        Catalogue
      </Link>
      <Suspense fallback={<p className="mt-10 text-muted">Loading…</p>}>
        {params.then(({ id }) => (
          <Book id={id} />
        ))}
      </Suspense>
    </main>
  )
}

async function Book({ id }: { id: string }) {
  const loaded = await Promise.all([book(id), readGenres()]).catch(() => null)
  if (!loaded) {
    return (
      <p className="mt-10">
        The database is not answering right now. Try again in a minute.
      </p>
    )
  }
  const [found, genres] = loaded
  if (!found) notFound()

  const genreNames = new Map(genres.map((genre) => [genre.id, genre.name]))
  const place = readingPlace(found)
  return (
    <article className="mt-2">
      <h1 className="text-4xl leading-tight font-light text-balance">
        {found.title}
      </h1>
      <ul className="mt-3 text-lg">
        {found.people
          .filter((person) => person.role !== 'other')
          .map((person) => (
            <li key={`${person.role} ${person.name}`}>
              {person.name}
              <span className="text-muted">
                {[
                  lifeYears(person.birth_year, person.death_year),
                  person.role !== 'author' && person.role,
                ]
                  .filter(Boolean)
                  .map((detail) => ` · ${detail}`)}
              </span>
            </li>
          ))}
      </ul>
      <a
        href={place.address}
        className="mt-6 inline-block rounded bg-ink px-4 py-2 text-paper"
      >
        Read it at {place.name === 'Internet Archive' && 'the '}
        {place.name}
      </a>

      <h2 className="mt-10 text-2xl">About this book</h2>
      <About book={found} />

      <dl className="mt-8 grid grid-cols-[auto_1fr] gap-x-8 gap-y-1.5">
        <Fact name="Language">{languageName(found.language)}</Fact>
        {found.print_year && (
          <Fact name="This copy was printed in">{found.print_year}</Fact>
        )}
        <Fact name="Genres">
          {found.genres.map((id) => genreNames.get(id) ?? id).join(', ')}
        </Fact>
        {found.subjects && <Fact name="Subjects">{found.subjects}</Fact>}
      </dl>
    </article>
  )
}

const SUMMARY_SOURCES = {
  gutenberg: 'Summary from Project Gutenberg.',
  gutenberg_automatic:
    'This summary was written by a computer, not by a person. It comes from Project Gutenberg and can contain mistakes.',
  open_library: 'Description by the volunteers of Open Library.',
}

function About({ book }: { book: BookPage }) {
  if (!book.summary || !book.summary_source) {
    return (
      <p className="mt-3 text-muted">
        We have no summary of this book. This is what we know about it:
      </p>
    )
  }
  return (
    <>
      <p className="mt-3 max-w-[65ch] leading-relaxed whitespace-pre-line">
        {book.summary}
      </p>
      <p className="mt-3 text-sm text-muted">
        {SUMMARY_SOURCES[book.summary_source]}
      </p>
    </>
  )
}

function Fact(props: { name: string; children: React.ReactNode }) {
  return (
    <>
      <dt className="text-muted">{props.name}</dt>
      <dd>{props.children}</dd>
    </>
  )
}
