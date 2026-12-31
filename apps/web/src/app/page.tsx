import Link from 'next/link'
import { BookRow } from '@/components/book-card'
import { ClockLine } from '@/components/clock-line'
import { GenreShelves } from '@/components/genre-shelves'
import { FromYourShelf } from '@/components/my-shelf/from-your-shelf'
import { ContinueReading } from '@/components/reader/continue-reading'
import { LitWall } from '@/components/lit-wall'
import { SearchBox } from '@/components/search-box'
import { BooksOnShelf } from '@/components/shelf'
import { shelfBooks } from '@/components/shelf/shelf-books'
import { Part, PartTitle } from '@/components/part'
import { TimeWalk } from '@/components/time-walk'
import { readHome } from '@/lib/home'
import { count, languageName, languageSlug } from '@/lib/names'

const LANGUAGES = 24
const TAKEN_OUT = 2 // the third book on the shelf shows its cover at once

export default async function Home() {
  const home = await readHome()
  if (!home) return <NoDatabase />
  const books = (genre: string) => count(home.genreCounts[genre] ?? 0)
  return (
    <main>
      <LitWall books={home.wall}>
        <h1 className="max-w-[9.5em] text-hero">
          Free books, and a quiet place to read them
        </h1>
        <p className="mt-7 mb-6.5 max-w-[37ch] text-lead text-(--room-soft)">
          Search {count(home.total)} books by title, author or subject. No
          account and no ads.
        </p>
        <SearchBox />
        <ClockLine />
      </LitWall>

      <Part
        title="Most read this month"
        text="Take a book off the shelf to see its cover."
        links={[['/browse', 'Browse all books']]}
      >
        <BooksOnShelf
          books={shelfBooks(
            home.shelf,
            home.summaries,
            home.shelf[TAKEN_OUT]?.id,
          )}
          startsWith={home.shelf[TAKEN_OUT]?.id}
        />
      </Part>

      <ContinueReading />
      <FromYourShelf />

      <Part
        id="time"
        title="Which writers were alive together?"
        text="Each line is one writer’s life. Drag across them to change the year."
        links={[['/time', 'See every writer']]}
        className="bg-[#0b5a60] text-white [--accent:var(--lamp)] [--soft:#c9e3e1]"
      >
        <TimeWalk writers={home.writers} />
      </Part>

      <section id="genres" className="later bg-mist pt-band">
        <div className="frame">
          <PartTitle
            title="The whole library on two shelves"
            text={`${Object.keys(home.genreCounts).length} genres, from novels to comics. The thicker the spine, the more books it holds.`}
          />
        </div>
        <GenreShelves genres={home.genres} counts={home.genreCounts} />
      </section>

      <Part
        title="Famous books"
        text="Books that people have read and talked about for a hundred years or more."
        links={[['/browse?famous=yes', 'See all famous books']]}
      >
        <BookRow books={home.famous} />
      </Part>

      <Part
        title="From India and Asia"
        text={`${books('india-and-asia')} books, from epics and folk tales to Tagore.`}
        links={[['/genre/india-and-asia', 'See all']]}
        className="bg-mist"
      >
        <BookRow books={home.asia} />
      </Part>

      <Part
        title="Inspiration"
        text={`${books('inspiration-and-self-improvement')} books about courage, habits and a good life.`}
        links={[['/genre/inspiration-and-self-improvement', 'See all']]}
      >
        <BookRow books={home.inspiring} />
      </Part>

      <Part
        title="Comics and rare books"
        text="Early comics and cartoons, and books printed centuries ago."
        links={[
          ['/genre/comics-and-cartoons', 'See the comics'],
          ['/genre/rare-and-early-books', 'See the rare books'],
        ]}
        className="bg-mist"
      >
        <BookRow books={home.comicsAndRare} />
      </Part>

      {/* Drawn at once: on a phone it is much higher than the browser would guess. */}
      <Part
        title="Read in your own language"
        className="[content-visibility:visible]!"
      >
        <ul className="flex flex-wrap items-baseline gap-x-[clamp(20px,3vw,44px)] gap-y-0.5 font-read leading-tight font-light tracking-[-0.02em]">
          {home.languages.slice(0, LANGUAGES).map(([code, books]) => (
            <li
              key={code}
              style={{ fontSize: `${(20 + Math.log10(books) * 11) / 16}rem` }}
              className="max-[350px]:text-3xl"
            >
              <Link
                href={`/language/${languageSlug(code)}`}
                className="inline-block py-1 decoration-1 underline-offset-[0.15em] hover:underline"
              >
                {languageName(code)}
                <small className="ml-2 font-ui text-small font-medium tracking-normal text-soft">
                  {count(books)}
                </small>
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-soft">
          And {home.languages.length - LANGUAGES} more. You can choose any of
          them in{' '}
          <Link href="/browse" className="link">
            Browse
          </Link>
          .
        </p>
      </Part>
    </main>
  )
}

function NoDatabase() {
  return (
    <main className="px-gutter py-[clamp(90px,16vh,190px)]">
      <h1 className="text-hero">
        Quiet <span className="block pl-[0.9em] italic">Place</span>
      </h1>
      <p className="mt-9 max-w-[37ch] text-lead text-soft">
        The catalogue is not connected here.
      </p>
      <Link href="/status" className="mt-7 button button-full">
        See the status
      </Link>
    </main>
  )
}
