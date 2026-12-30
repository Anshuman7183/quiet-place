import Link from 'next/link'
import type { ReactNode } from 'react'
import type { Collection } from '@/lib/collection'
import { count } from '@/lib/names'
import { BookRow } from '../book-card'
import { Part } from '../part'
import { BooksOnShelf } from '../shelf'
import { shelfBooks } from '../shelf/shelf-books'

const ENOUGH_FOR_A_ROW = 5
const TAKEN_OUT = 2 // the third book on the shelf shows its cover at once

type Props = {
  title: string
  ownName?: ReactNode // of a language
  background?: string
  collection: Collection
  address: string // the same books in Browse
  more: {
    title: string
    links: [address: string, name: string, books: number][]
  }
}

/** The page of a genre or a language. */
export function CollectionPage(props: Props) {
  const { title, address, collection, more } = props
  const { total, mostRead, famous, oldest } = collection
  const isSmall = total <= mostRead.length
  return (
    <main>
      <PageTop background={props.background}>
        <h1 className="text-hero wrap-anywhere">{title}</h1>
        {props.ownName}
        <p className="mt-5 text-lead text-soft">
          {count(total)} {total === 1 ? 'book' : 'books'}, all free to read.
        </p>
        <Link href={address} className="mt-7 button">
          Search and filter them
        </Link>
      </PageTop>

      <Part
        title={isSmall ? 'All of them' : 'Most read'}
        text="Take a book off the shelf to see its cover."
        links={isSmall ? [] : [[address, `See all ${count(total)}`]]}
      >
        <BooksOnShelf
          books={shelfBooks(
            mostRead,
            collection.summaries,
            mostRead[TAKEN_OUT]?.id,
          )}
          startsWith={mostRead[TAKEN_OUT]?.id}
        />
      </Part>

      {famous.length >= ENOUGH_FOR_A_ROW && (
        <Part
          title="Famous books"
          links={[[`${address}&famous=yes`, 'See all famous ones']]}
          className="bg-mist"
        >
          <BookRow books={famous} />
        </Part>
      )}
      {!isSmall && (
        <Part
          title="By the oldest writers"
          links={[[`${address}&sort=oldest`, 'See more']]}
        >
          <BookRow books={oldest} />
        </Part>
      )}
      {more.links.length > 0 && (
        <Part title={more.title} className="bg-mist">
          <ul className="flex flex-wrap gap-2.5">
            {more.links.map(([link, name, books]) => (
              <li key={link}>
                <Link
                  href={link}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line bg-page px-4 hover:border-edge"
                >
                  {name}
                  <small className="text-small text-soft">{count(books)}</small>
                </Link>
              </li>
            ))}
          </ul>
        </Part>
      )}
    </main>
  )
}

/** The dark top of a page, in the colour of its books. */
export function PageTop(props: { background?: string; children: ReactNode }) {
  return (
    <section
      className="on-night bg-page px-gutter py-band text-ink [--soft:#dbe8e6]"
      style={{ background: props.background }}
    >
      <div className="mx-auto max-w-310">{props.children}</div>
    </section>
  )
}

/** The same place while the page is on its way. */
export function PageArriving() {
  return (
    <main>
      <PageTop>
        <div role="status">
          <span className="sr-only">Looking for the books</span>
          <div
            aria-hidden
            className="h-[calc(var(--text-hero)*1.05)] w-3/5 rounded-xl bg-white/10"
          />
          <div aria-hidden className="mt-5 h-7 w-2/5 rounded-lg bg-white/10" />
          <div
            aria-hidden
            className="mt-7 h-11.5 w-52 rounded-full bg-white/10"
          />
        </div>
      </PageTop>
      <div aria-hidden className="px-gutter py-band">
        <div className="mx-auto max-w-310">
          <div className="h-12 w-60 rounded-xl bg-mist" />
          <div className="mt-24 h-75 border-b-12 border-shelf bg-mist" />
        </div>
      </div>
    </main>
  )
}
