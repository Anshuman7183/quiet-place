import Link from 'next/link'
import { LightButton } from './light-button'

const LINKS = [
  ['/browse', 'Browse'],
  ['/#genres', 'Genres'],
] as const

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
      <div className="flex min-h-header items-center gap-1.5 px-gutter">
        <Link
          href="/"
          className="mr-auto py-3 font-read text-[23px] leading-none tracking-[-0.03em] whitespace-nowrap italic"
        >
          Quiet Place
        </Link>
        <nav aria-label="Main">
          {LINKS.map(([address, name]) => (
            <Link
              key={address}
              href={address}
              className="inline-flex min-h-11 items-center rounded-full px-3 font-medium hover:bg-current/12"
            >
              {name}
            </Link>
          ))}
        </nav>
        <LightButton />
      </div>
    </header>
  )
}
