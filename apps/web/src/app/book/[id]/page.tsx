import { chooseLook } from '@quiet-place/shared'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense, type ReactNode } from 'react'
import { BookCard, coverOf } from '@/components/book-card'
import { ArrivingVolume, BookVolume } from '@/components/book-page/book-volume'
import { OtherEditions } from '@/components/book-page/other-editions'
import { ROW } from '@/components/card'
import { Cover } from '@/components/cover'
import { SaveButton } from '@/components/my-shelf/buttons'
import { ReadButton } from '@/components/reader/read-button'
import { BuyACopy } from '@/components/shops'
import {
  authorOf,
  readContemporaries,
  readMoreBy,
  readSimilar,
  readWholeBook,
  type WholeBook,
} from '@/lib/book-page'
import { mayRead } from '@/lib/book-text/fetch-book'
import {
  SUMMARY_SOURCES,
  languageName,
  languageSlug,
  languageTag,
  lifeYears,
  readingPlace,
} from '@/lib/names'
import { shopWords } from '@/lib/shops'
import { tintOf } from '@/lib/tint'

// One book is ready from the start. All others are made when somebody opens them
// for the first time, and then kept.
export const generateStaticParams = () => [{ id: '1342' }]

export async function generateMetadata({
  params,
}: PageProps<'/book/[id]'>): Promise<Metadata> {
  const book = await readWholeBook((await params).id).catch(() => null)
  if (!book) return { title: 'Book · Quiet Place' }
  const by = book.authors.length > 0 ? ` by ${book.authors.join(', ')}` : ''
  return {
    title: `${book.title}${by} · Quiet Place`,
    description: book.summary?.slice(0, 160),
  }
}

export default function BookPageRoute({ params }: PageProps<'/book/[id]'>) {
  return (
    <main>
      <Suspense fallback={<Arriving />}>
        {params.then(({ id }) => (
          <Book id={id} />
        ))}
      </Suspense>
    </main>
  )
}

async function Book({ id }: { id: string }) {
  const book = await readWholeBook(id)
  if (!book) notFound()
  const place = readingPlace(book)
  const placeName =
    place.name === 'Internet Archive' ? `the ${place.name}` : place.name
  const isReadHere = book.scan_id !== null || mayRead(book)
  const { colours } = chooseLook({ id: book.id, genre: book.primary_genre })
  const language = languageTag(book.language)
  const author = authorOf(book)
  const moreBy = author && readMoreBy(author.id, book.id)
  // React sends a part of the page right away only while it is small, about 12 KB with
  // the header. So everything big has a <Suspense> of its own, and the title is first.
  return (
    <>
      <Top background={tintOf(colours)}>
        <BookVolume
          title={book.title}
          cover={
            <Suspense fallback={<PlainCover colour={colours[0]} />}>
              <Cover book={coverOf(book)} isLive />
            </Suspense>
          }
        >
          <TitlePage book={book} />
        </BookVolume>
        <div>
          <h1 lang={language} dir="auto" className="text-title wrap-anywhere">
            {book.title}
          </h1>
          <People book={book} />
          <p className="flex flex-wrap items-center gap-3 pt-7">
            {isReadHere ? (
              <ReadButton id={book.id} />
            ) : (
              <a href={place.address} className="button button-full">
                Read it at {placeName}
              </a>
            )}
            <SaveButton id={book.id} title={book.title} />
            <span className="text-small text-soft">
              Free, without an account.{' '}
              {isReadHere ? (
                <a href={place.address} className="link">
                  See the original at {placeName}
                </a>
              ) : (
                'We can only link to this one.'
              )}
            </span>
          </p>
          <About book={book} />
          <Facts book={book} />
        </div>
      </Top>

      <Suspense>
        {book.other_editions.length > 0 && <OtherEditions book={book} />}
      </Suspense>
      <Suspense fallback={<ArrivingRow />}>
        <MoreBy book={book} answer={moreBy} />
      </Suspense>
      <Suspense fallback={<ArrivingRow />}>
        <Similar book={book} moreBy={moreBy} />
      </Suspense>
      <Suspense>
        <Buy
          book={book}
          place={isReadHere ? `/book/${book.id}/read` : place.address}
        />
      </Suspense>
    </>
  )
}

function Buy({ book, place }: { book: WholeBook; place: string }) {
  return (
    <section className="px-gutter py-band">
      <div className="mx-auto max-w-310 border-t border-line pt-8">
        <h2 className="font-read text-2xl font-light">Buy a copy</h2>
        <p className="mt-2 mb-5 max-w-[56ch] text-soft">
          You can{' '}
          <a href={place} className="link">
            read this book for free
          </a>
          . If you want your own copy, these shops may have one. We earn nothing
          from it.
        </p>
        <BuyACopy
          id={book.id}
          words={shopWords(book)}
          hasPrices={Boolean(process.env.GOOGLE_BOOKS_API_KEY)}
        />
      </div>
    </section>
  )
}

type MoreByAnswer = ReturnType<typeof readMoreBy> | undefined

async function MoreBy(props: { book: WholeBook; answer: MoreByAnswer }) {
  const books = await props.answer
  if (!books?.length) return null
  return (
    <Row title={`More by ${props.book.authors[0]}`}>
      {books.map((other) => (
        <BookCard key={other.id} book={other} />
      ))}
    </Row>
  )
}

async function Similar(props: { book: WholeBook; moreBy: MoreByAnswer }) {
  const [books, moreBy] = await Promise.all([
    readSimilar(props.book),
    props.moreBy,
  ])
  if (!books?.length) return null
  return (
    <Row
      title={
        moreBy?.length
          ? 'Books like it by other writers'
          : 'Books like this one'
      }
    >
      {books.map(({ book: other, reason }) => (
        <BookCard key={other.id} book={other} note={reason} />
      ))}
    </Row>
  )
}

/** The dark part of the page, with the book on the left. */
function Top(props: { background?: string; children: ReactNode }) {
  return (
    <section
      className="on-night overflow-clip bg-page px-gutter pt-9 pb-band text-ink [--soft:#dbe8e6]"
      style={{ background: props.background }}
    >
      <div className="mx-auto grid max-w-310 items-center gap-[clamp(30px,5vw,80px)] min-[801px]:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        {props.children}
      </div>
    </section>
  )
}

const PlainCover = ({ colour }: { colour: string }) => (
  <span
    className="block aspect-2/3 rounded-[2px_5px_5px_2px]"
    style={{ background: colour }}
  />
)

/** Until the book is here. The cover that was opened is already in its place. */
function Arriving() {
  return (
    <Top>
      <ArrivingVolume />
      <div role="status">
        <span className="sr-only">Opening the book</span>
        <div aria-hidden className="h-14 w-4/5 rounded-xl bg-white/10" />
        <div aria-hidden className="mt-5 h-6 w-2/5 rounded-lg bg-white/10" />
        <div aria-hidden className="mt-9 h-36 rounded-xl bg-white/10" />
      </div>
    </Top>
  )
}

/** A row that is on its way. */
const ArrivingRow = () => (
  <div aria-hidden className="px-gutter pt-band">
    <div className="mx-auto max-w-310">
      <div className="h-10 w-72 max-w-full rounded-xl bg-mist" />
      <div className="mt-10 flex gap-[clamp(16px,2vw,28px)] overflow-hidden">
        {[0, 1, 2, 3, 4, 5].map((place) => (
          <div
            key={place}
            className="aspect-2/3 w-[clamp(142px,15.4vw,196px)] flex-none rounded-[2px_5px_5px_2px] bg-mist"
          />
        ))}
      </div>
    </div>
  </div>
)

function People({ book }: { book: WholeBook }) {
  const roles = ['author', 'editor', 'translator']
  const people = book.persons
    .filter(({ role }) => roles.includes(role))
    .sort((a, b) => roles.indexOf(a.role) - roles.indexOf(b.role))
  return (
    <ul className="mt-4 text-[19px]">
      {people.map(({ id, name, role, ...person }) => (
        <li key={`${id} ${role}`}>
          <Link href={`/author/${id}`} className="link">
            {name}
          </Link>
          <span className="text-soft">
            {role !== 'author' && `, ${role}`}
            {[
              lifeYears(
                person.birth_year,
                person.death_year,
                person.years_are_guess,
              ),
            ]
              .filter(Boolean)
              .map((years) => `, ${years}`)}
          </span>
        </li>
      ))}
    </ul>
  )
}

function About({ book }: { book: WholeBook }) {
  return (
    <>
      <h2 className="mt-6.5 font-ui text-base font-medium text-soft">
        About this book
      </h2>
      {book.summary && book.summary_source ? (
        <>
          <p className="mt-2 max-w-[60ch] text-[17px] whitespace-pre-line">
            {book.summary}
          </p>
          <p className="mt-2.5 max-w-[60ch] text-small text-soft">
            {SUMMARY_SOURCES[book.summary_source].long}
          </p>
        </>
      ) : (
        <p className="mt-2 max-w-[60ch] text-[17px]">
          We have no summary of this book.
          {book.subjects && ` It is about: ${book.subjects}.`}
        </p>
      )}
    </>
  )
}

function Facts({ book }: { book: WholeBook }) {
  return (
    <dl className="my-7.5 grid grid-cols-2 gap-4.5 border-y border-line py-5">
      <Fact name={book.genres.length > 1 ? 'Genres' : 'Genre'}>
        {listed(
          book.genres.map((id) => (
            <FactLink key={id} address={`/genre/${id}`}>
              {book.genre_names[id] ?? id}
            </FactLink>
          )),
        )}
      </Fact>
      <Fact name="Language">
        <FactLink address={`/language/${languageSlug(book.language)}`}>
          {languageName(book.language)}
        </FactLink>
      </Fact>
      {book.print_year && (
        <Fact name="This copy was printed in">{book.print_year}</Fact>
      )}
      {book.reading_ease !== null && (
        <Fact name="Reading ease">{easeInWords(book.reading_ease)}</Fact>
      )}
      <SameTime book={book} />
    </dl>
  )
}

function SameTime({ book }: { book: WholeBook }) {
  const author = authorOf(book)
  if (!author || author.birth_year === null || author.death_year === null)
    return null
  const { id, birth_year, death_year } = author
  // While it loads, an empty line keeps its place.
  return (
    <Suspense fallback={<div className="col-span-full h-12" />}>
      {readContemporaries(id, birth_year, death_year).then(
        (writers) =>
          writers &&
          writers.length > 0 && (
            <Fact name="Writers alive at the same time" isWide>
              {listed(
                writers.map((writer) => (
                  <FactLink key={writer.id} address={`/author/${writer.id}`}>
                    {writer.name}
                  </FactLink>
                )),
              )}
            </Fact>
          ),
      )}
    </Suspense>
  )
}

/** The same limits as in the filter "Reading ease". */
function easeInWords(ease: number): string {
  if (ease >= 70) return 'Easy to read'
  return ease >= 50 ? 'Not too hard' : 'Hard to read'
}

const listed = (items: ReactNode[]) =>
  items.flatMap((item, index) => (index > 0 ? [', ', item] : [item]))

function Fact(props: { name: string; isWide?: boolean; children: ReactNode }) {
  return (
    <div className={props.isWide ? 'col-span-full' : undefined}>
      <dt className="text-small text-soft">{props.name}</dt>
      <dd className="mt-0.5 font-read text-[19px] leading-snug">
        {props.children}
      </dd>
    </div>
  )
}

const FactLink = (props: { address: string; children: ReactNode }) => (
  <Link href={props.address} className="link">
    {props.children}
  </Link>
)

/** What stands behind the cover. */
function TitlePage({ book }: { book: WholeBook }) {
  const [firstSentence] = book.summary?.match(/^.{20,200}?[.!?](?=\s|$)/s) ?? []
  return (
    <>
      <p lang={languageTag(book.language)} className="text-xl leading-tight">
        {book.title}
      </p>
      <p className="mt-3 text-[15px] italic">{book.authors.join(', ')}</p>
      {firstSentence && (
        <p className="my-auto line-clamp-6 text-[15px] leading-relaxed">
          {firstSentence}
        </p>
      )}
      <p className="mt-auto pt-3 text-[13px]">
        In {languageName(book.language)}
      </p>
    </>
  )
}

function Row(props: { title: string; children: ReactNode[] }) {
  return (
    <section className="px-gutter pt-band">
      <div className="mx-auto max-w-310">
        <h2 className="mb-[clamp(24px,3vw,40px)] text-part">{props.title}</h2>
        <ul className={ROW}>
          {props.children.map((child, index) => (
            <li key={index} className="snap-start">
              {child}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
