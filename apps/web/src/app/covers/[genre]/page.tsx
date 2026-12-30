import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { BookCard } from '@/components/book-card'
import { readGenres, readMostRead } from '@/lib/catalogue'

export const metadata: Metadata = {
  title: '60 covers of one genre · Quiet Place',
  robots: { index: false },
}

// A page for the review of Stage 4. It goes away before the new design is live.
export default function GenreCoversPage({
  params,
}: PageProps<'/covers/[genre]'>) {
  return (
    <main className="mx-auto w-full max-w-310 px-gutter py-12">
      <Suspense fallback={<p>Drawing the covers…</p>}>
        {params.then(({ genre }) => (
          <Covers wanted={genre} />
        ))}
      </Suspense>
    </main>
  )
}

async function Covers({ wanted }: { wanted: string }) {
  const [genres, books] = await Promise.all([
    readGenres(),
    readMostRead({ genres: [wanted] }, 5),
  ])
  const genre = genres.find(({ id }) => id === wanted)
  if (!genre) notFound()
  const main = books.filter((book) => book.primary_genre === wanted)
  return (
    <>
      <h1 className="text-title">{genre.name}</h1>
      <ul className="mt-8 grid grid-cols-2 gap-x-[clamp(16px,2.4vw,32px)] gap-y-9 min-[801px]:grid-cols-[repeat(auto-fill,minmax(150px,1fr))]">
        {main.slice(0, 60).map((book) => (
          <li key={book.id}>
            <BookCard book={book} />
          </li>
        ))}
      </ul>
    </>
  )
}
