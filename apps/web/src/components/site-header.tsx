import Link from 'next/link'
import { LightButton } from './light-button'
import { ShelfLink } from './my-shelf/buttons'

const LINK =
  'inline-flex min-h-11 items-center gap-1.75 rounded-full px-3 font-medium whitespace-nowrap hover:bg-current/12 max-[800px]:px-2.25 max-[350px]:gap-1 max-[350px]:px-1 max-[350px]:text-[15px]'

/** Clear above a wall of books, see lit-wall.module.css. */
export function SiteHeader() {
  return (
    <header
      data-header
      className="sticky top-0 z-20 border-b border-line bg-page transition-colors duration-300"
    >
      <a
        href="#content"
        className="button button-full absolute top-2.5 left-gutter z-10 -translate-y-20 focus:translate-y-0"
      >
        Skip to the content
      </a>
      <div className="flex min-h-header items-center gap-1.5 px-gutter max-[800px]:gap-0">
        <Link
          href="/"
          className="mr-auto inline-flex min-h-11 items-center font-read text-[23px] leading-none max-[350px]:text-[19px] tracking-[-0.03em] whitespace-nowrap italic"
        >
          Quiet Place
        </Link>
        <nav aria-label="Main" className="flex">
          <Link href="/browse" className={LINK}>
            Browse
          </Link>
          <Link href="/#genres" className={`${LINK} max-[800px]:hidden`}>
            Genres
          </Link>
          <ShelfLink className={LINK} />
        </nav>
        <LightButton />
        {/* Not a Link, because every press must ask the server for another book. */}
        <a href="/surprise" className={`${LINK} max-[800px]:hidden`}>
          Surprise me
        </a>
      </div>
    </header>
  )
}
