import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = { title: 'More free comics · Quiet Place' }

const SITES = [
  {
    name: 'Digital Comic Museum',
    address: 'https://digitalcomicmuseum.com/',
  },
  { name: 'Comic Book Plus', address: 'https://comicbookplus.com/' },
]

export default function FreeComics() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-12 sm:px-10">
      <Link href="/catalogue" className="text-muted hover:text-ink">
        Catalogue
      </Link>
      <h1 className="mt-2 text-4xl font-light">More free comics</h1>
      <p className="mt-4 max-w-[60ch] text-lg">
        These two sites collect American comics from the 1930s to the 1950s that
        they believe are in the public domain. We don’t copy anything from them.
      </p>
      <ul className="mt-6 space-y-3 text-lg">
        {SITES.map((site) => (
          <li key={site.address}>
            <a
              href={site.address}
              className="text-leaf underline underline-offset-4"
            >
              {site.name}
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-6">
        Our own old cartoons and caricatures are in the catalogue, under{' '}
        <Link
          href="/catalogue?genre=comics-and-cartoons"
          className="text-leaf underline underline-offset-4"
        >
          Comics and Cartoons
        </Link>
        .
      </p>
    </main>
  )
}
