import Link from 'next/link'

const LINK = 'block py-2.5 link'

export function SiteFooter() {
  return (
    <footer className="on-night mt-auto bg-page px-gutter py-14 text-ink">
      <div className="mx-auto grid max-w-310 gap-9 md:grid-cols-[1.6fr_1fr_1fr]">
        <div>
          <h2 className="font-read text-xl">Books that belong to everyone</h2>
          <p className="mt-2.5 max-w-[46ch] text-soft">
            Every book here is free to read. The texts come from Project
            Gutenberg, and the scans from the Internet Archive.
          </p>
        </div>
        <nav aria-label="Library">
          <h2 className="font-read text-xl">Library</h2>
          <Link href="/browse" className={LINK}>
            Browse
          </Link>
          <Link href="/#genres" className={LINK}>
            Genres
          </Link>
          <Link href="/time" className={LINK}>
            Walk through time
          </Link>
          <Link href="/shelf" className={LINK}>
            My shelf
          </Link>
          <a href="/surprise" className={LINK}>
            Surprise me
          </a>
          <Link href="/free-comics" className={LINK}>
            More free comics
          </Link>
        </nav>
        <nav aria-label="About">
          <h2 className="font-read text-xl">About</h2>
          <a
            href="https://github.com/Anshuman7183/quiet-place"
            className={LINK}
          >
            Source code
          </a>
          <a
            href="https://github.com/Anshuman7183/quiet-place/blob/main/docs/SOURCES.md"
            className={LINK}
          >
            Sources and licences
          </a>
          <Link href="/status" className={LINK}>
            Status
          </Link>
        </nav>
      </div>
    </footer>
  )
}
