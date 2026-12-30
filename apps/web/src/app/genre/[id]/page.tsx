import { STYLES } from '@quiet-place/shared'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { CollectionPage, PageArriving } from '@/components/collection-page'
import { readGenres } from '@/lib/catalogue'
import { readCollection } from '@/lib/collection'
import { languageName } from '@/lib/names'
import { tintOf } from '@/lib/tint'

const LANGUAGES = 24

// One genre is ready from the start. The others are kept after the first visit.
export const generateStaticParams = () => [{ id: 'poetry' }]

const nameOf = async (id: string) =>
  (await readGenres()).find((genre) => genre.id === id)?.name

export async function generateMetadata({
  params,
}: PageProps<'/genre/[id]'>): Promise<Metadata> {
  const name = await nameOf((await params).id)
  return {
    title: `${name ?? 'Genre'} · Quiet Place`,
    description: name && `Free books to read: ${name}.`,
  }
}

export default function GenrePage({ params }: PageProps<'/genre/[id]'>) {
  return (
    <Suspense fallback={<PageArriving />}>
      {params.then(({ id }) => (
        <Genre id={id} />
      ))}
    </Suspense>
  )
}

async function Genre({ id }: { id: string }) {
  const name = await nameOf(id)
  if (!name) notFound()
  const collection = await readCollection({ genres: [id] })
  if (!collection) notFound()
  const address = `/browse?genre=${id}`
  const colours = STYLES[id]?.colours[0]
  return (
    <CollectionPage
      title={name}
      background={colours && tintOf(colours)}
      collection={collection}
      address={address}
      more={{
        title: 'In other languages',
        links: collection.languages
          .filter(([code]) => code !== 'en')
          .slice(0, LANGUAGES)
          .map(([code, books]) => [
            `${address}&language=${code}`,
            languageName(code),
            books,
          ]),
      }}
    />
  )
}
