import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { CollectionPage, PageArriving } from '@/components/collection-page'
import { findLanguage, readCollection } from '@/lib/collection'
import { languageName, languageTag, ownLanguageName } from '@/lib/names'

// One language is ready from the start. The others are kept after the first visit.
export const generateStaticParams = () => [{ name: 'french' }]

export async function generateMetadata({
  params,
}: PageProps<'/language/[name]'>): Promise<Metadata> {
  const code = await findLanguage((await params).name)
  if (!code) return { title: 'Language · Quiet Place' }
  const name = languageName(code)
  return {
    title: `Books in ${name} · Quiet Place`,
    description: `Free books to read in ${name}.`,
  }
}

export default function LanguagePage({
  params,
}: PageProps<'/language/[name]'>) {
  return (
    <Suspense fallback={<PageArriving />}>
      {params.then(({ name }) => (
        <Language slug={name} />
      ))}
    </Suspense>
  )
}

async function Language({ slug }: { slug: string }) {
  const code = await findLanguage(slug)
  if (!code) notFound()
  const collection = await readCollection({ languages: [code] })
  if (!collection) notFound()
  const address = `/browse?language=${code}`
  const ownName = ownLanguageName(code)
  return (
    <CollectionPage
      title={languageName(code)}
      ownName={
        ownName && (
          <p
            lang={languageTag(code)}
            className="mt-3 font-read text-part text-soft"
          >
            {ownName}
          </p>
        )
      }
      collection={collection}
      address={address}
      more={{
        title: 'By genre',
        links: collection.genres.map(({ id, name, books }) => [
          `${address}&genre=${id}`,
          name,
          books,
        ]),
      }}
    />
  )
}
