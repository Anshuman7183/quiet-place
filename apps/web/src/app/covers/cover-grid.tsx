import Link from 'next/link'
import { Cover } from '@/components/cover'
import { languageName, languageTag } from '@/lib/catalogue'
import type { PreviewBook } from './books'

export function CoverGrid(props: { books: PreviewBook[]; areLive?: boolean }) {
  return (
    <ul className="mt-8 grid grid-cols-2 gap-x-[clamp(16px,2.4vw,32px)] gap-y-9 min-[801px]:grid-cols-[repeat(auto-fill,minmax(150px,1fr))]">
      {props.books.map((book) => (
        <li key={book.id}>
          <Link href={`/book/${book.id}`} prefetch={false} className="block">
            <Cover book={book} isLive={props.areLive} />
            <strong
              lang={languageTag(book.language)}
              dir="auto"
              className="mt-3.5 line-clamp-3 font-read leading-tight font-medium wrap-anywhere"
            >
              {book.title}
            </strong>
          </Link>
          <p className="mt-1 text-small text-soft">
            {languageName(book.language)}
          </p>
        </li>
      ))}
    </ul>
  )
}
