import { chooseLook } from '@quiet-place/shared'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { PageArriving, PageTop } from '@/components/collection-page'
import { Part } from '@/components/part'
import { BooksOnShelf } from '@/components/shelf'
import { shelfBooks } from '@/components/shelf/shelf-books'
import { readAuthor, type Work } from '@/lib/author-page'
import { count, languageName, languageTag, lifeYears } from '@/lib/names'
import { tintOf } from '@/lib/tint'

const TAKEN_OUT = 2 // the third book on the shelf shows its cover at once

// What somebody did for a book, in the order of the page.
const PARTS = {
  author: 'All books',
  editor: 'Edited by',
  translator: 'Translated by',
  other: 'With a part by',
}

// One author is ready from the start: Jane Austen. The others are kept after the
// first visit.
export const generateStaticParams = () => [{ id: '68' }]

export async function generateMetadata({
  params,
}: PageProps<'/author/[id]'>): Promise<Metadata> {
  const author = await readAuthor((await params).id).catch(() => null)
  if (!author) return { title: 'Author · Quiet Place' }
  return {
    title: `${author.name} · Quiet Place`,
    description: `Free books by ${author.name}.`,
  }
}

export default function AuthorPage({ params }: PageProps<'/author/[id]'>) {
  return (
    <Suspense fallback={<PageArriving />}>
      {params.then(({ id }) => (
        <Author id={id} />
      ))}
    </Suspense>
  )
}

async function Author({ id }: { id: string }) {
  const author = await readAuthor(id)
  if (!author || author.works.length + author.forAdults === 0) notFound()
  const { name, works, onShelf, forAdults } = author
  const years = lifeYears(
    author.birth_year,
    author.death_year,
    author.years_are_guess,
  )
  const first = onShelf[0] ?? works[0]
  const total = new Set(works.map((work) => work.id)).size
  return (
    <main>
      <PageTop
        background={
          first &&
          tintOf(chooseLook({ ...first, genre: first.primary_genre }).colours)
        }
      >
        <h1 className="text-hero wrap-anywhere">{name}</h1>
        <p className="mt-5 text-lead text-soft">
          {years && (
            <span className="inline-block first-letter:uppercase">
              {years}.
            </span>
          )}{' '}
          {count(total)} {total === 1 ? 'book' : 'books'} here.
        </p>
        {forAdults > 0 && (
          <p className="mt-3 text-soft">
            Books for adults are not in this list. A search for the title finds
            them.
          </p>
        )}
        {author.sameTime.length > 0 && (
          <p className="mt-6 max-w-[60ch]">
            <span className="text-soft">Alive at the same time: </span>
            {author.sameTime.map((writer, index) => (
              <span key={writer.id}>
                {index > 0 && ', '}
                <Link href={`/author/${writer.id}`} className="link">
                  {writer.name}
                </Link>
              </span>
            ))}
          </p>
        )}
      </PageTop>

      {onShelf.length > 0 && (
        <Part
          title="Most read"
          text="Take a book off the shelf to see its cover."
        >
          <BooksOnShelf
            books={shelfBooks(
              onShelf,
              author.summaries,
              (onShelf[TAKEN_OUT] ?? onShelf[0])?.id,
            )}
            startsWith={(onShelf[TAKEN_OUT] ?? onShelf[0])?.id}
          />
        </Part>
      )}

      {Object.entries(PARTS).map(([role, title]) => (
        <Works
          key={role}
          title={role === 'author' ? title : `${title} ${name}`}
          works={works.filter((work) => work.role === role)}
        />
      ))}

      {author.namesakes.length > 0 && (
        <Part
          title="The same name"
          text="Our catalogue joins two libraries. We don’t know if this is the same person."
        >
          <ul className="flex flex-wrap gap-2.5">
            {author.namesakes.map((other) => (
              <li key={other.id}>
                <Link href={`/author/${other.id}`} className="button">
                  {other.name}
                </Link>
              </li>
            ))}
          </ul>
        </Part>
      )}
    </main>
  )
}

/** A plain list, because some people have hundreds of books. */
function Works({ title, works }: { title: string; works: Work[] }) {
  if (works.length === 0) return null
  const inOrder = [...works].sort((a, b) => a.title.localeCompare(b.title))
  return (
    <Part title={title} className="bg-mist not-last:border-b border-line">
      <ul className="gap-x-10 min-[801px]:columns-2">
        {inOrder.map((work) => (
          <li key={work.id} className="break-inside-avoid border-t border-line">
            <Link
              href={`/book/${work.id}`}
              className="block py-2.5 hover:underline"
            >
              <span
                lang={languageTag(work.language)}
                className="font-read text-[17px] leading-snug wrap-anywhere"
              >
                {work.title}
              </span>{' '}
              <small className="text-small whitespace-nowrap text-soft">
                {[
                  work.language !== 'en' && languageName(work.language),
                  work.print_year && `printed ${work.print_year}`,
                ]
                  .filter(Boolean)
                  .join(', ')}
              </small>
            </Link>
          </li>
        ))}
      </ul>
    </Part>
  )
}
