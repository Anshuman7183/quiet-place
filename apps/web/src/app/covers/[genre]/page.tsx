import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { readGenres } from '@/lib/catalogue'
import { readGenre } from '../books'
import { CoverGrid } from '../cover-grid'

export const metadata: Metadata = {
  title: '60 covers of one genre · Quiet Place',
  robots: { index: false },
}

export default function GenreCoversPage({
  params,
}: PageProps<'/covers/[genre]'>) {
  return (
    <main className="mx-auto w-full max-w-310 px-gutter py-12">
      <Link href="/covers" className="link">
        All covers
      </Link>
      <Suspense fallback={<p className="mt-10">Drawing the covers…</p>}>
        {params.then(({ genre }) => (
          <Covers wanted={genre} />
        ))}
      </Suspense>
    </main>
  )
}

async function Covers({ wanted }: { wanted: string }) {
  const loaded = await Promise.all([readGenres(), readGenre(wanted)]).catch(
    () => null,
  )
  if (!loaded) return <p className="mt-10">The database is not answering.</p>
  const [genres, books] = loaded
  const genre = genres.find(({ id }) => id === wanted)
  if (!genre) notFound()
  return (
    <>
      <h1 className="mt-4 text-title">{genre.name}</h1>
      <CoverGrid books={books} />
    </>
  )
}
