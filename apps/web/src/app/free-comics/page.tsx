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
    <main className="mx-auto w-full max-w-3xl px-gutter py-12">
      <Link href="/catalogue" className="text-soft link">
        Catalogue
      </Link>
      <h1 className="mt-2 text-title">More free comics</h1>
      <p className="mt-4 max-w-[60ch] text-lg">
        These two sites collect American comics from the 1930s to the 1950s that
        they believe are in the public domain. We don’t copy anything from them.
      </p>
      <ul className="mt-6 space-y-3 text-lg">
        {SITES.map((site) => (
          <li key={site.address}>
            <a href={site.address} className="link">
              {site.name}
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-6">
        Our own old cartoons and caricatures are in the catalogue, under{' '}
        <Link href="/catalogue?genre=comics-and-cartoons" className="link">
          Comics and Cartoons
        </Link>
        .
      </p>
    </main>
  )
}
