import Link from 'next/link'
import type { WholeBook } from '@/lib/book-page'
import { PLACES } from '@/lib/browse'
import { languageTag } from '@/lib/names'

const AT_ONCE = 6

/** The same book from another translator, printer or library. */
export function OtherEditions({ book }: { book: WholeBook }) {
  const editions = book.other_editions
  const items = editions.map((edition) => (
    <li key={edition.id} className="border-t border-line">
      <Link
        href={`/book/${edition.id}`}
        className="group block py-3.5 hover:bg-mist"
      >
        <strong
          lang={languageTag(book.language)}
          dir="auto"
          className="font-read text-[19px] leading-snug font-normal wrap-anywhere group-hover:underline"
        >
          {edition.title}
        </strong>
        <span className="block text-small text-soft">
          {[
            ...edition.helpers,
            edition.print_year && `printed in ${edition.print_year}`,
            edition.source === 'gutenberg'
              ? `${PLACES.gutenberg}, number ${edition.id}`
              : `scan at the ${PLACES.archive}`,
          ]
            .filter(Boolean)
            .join(', ')}
        </span>
      </Link>
    </li>
  ))
  return (
    <section className="px-gutter pt-band">
      <div className="mx-auto max-w-310">
        <h2 className="text-part">
          {editions.length === 1
            ? 'One more edition'
            : `${editions.length} more editions`}
        </h2>
        <p className="mt-2.5 mb-6 max-w-[56ch] text-soft">
          The same book again, for example by another translator, from another
          year or from another library.
        </p>
        <ul>{items.slice(0, AT_ONCE)}</ul>
        {items.length > AT_ONCE && (
          <details>
            <summary className="flex min-h-11 items-center border-t border-line link">
              Show {items.length - AT_ONCE} more
            </summary>
            <ul>{items.slice(AT_ONCE)}</ul>
          </details>
        )}
      </div>
    </section>
  )
}
