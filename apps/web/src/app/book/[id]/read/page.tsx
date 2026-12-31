import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { Suspense } from 'react'
import { Reader } from '@/components/reader'
import { READER_FONTS } from '@/components/reader/fonts'
import { ScanReader } from '@/components/reader/scan'
import { readWholeBook } from '@/lib/book-page'
import { mayRead } from '@/lib/book-text/fetch-book'
import { languageTag, readingPlace } from '@/lib/names'

export const generateStaticParams = () => [{ id: '1342' }]

export async function generateMetadata({
  params,
}: PageProps<'/book/[id]/read'>): Promise<Metadata> {
  const book = await readWholeBook((await params).id).catch(() => null)
  return {
    title: book ? `Reading ${book.title} · Quiet Place` : 'Read · Quiet Place',
    robots: { index: false },
  }
}

export default function ReadPage({ params }: PageProps<'/book/[id]/read'>) {
  return (
    <Suspense
      fallback={
        <p
          role="status"
          className="grid min-h-dvh place-items-center text-lead text-soft"
        >
          Opening the book…
        </p>
      }
    >
      {params.then(({ id }) => (
        <Text id={id} />
      ))}
    </Suspense>
  )
}

/** The page has no words of the book in it. The browser asks for them. */
async function Text({ id }: { id: string }) {
  const book = await readWholeBook(id)
  if (!book) notFound()
  const about = {
    id: book.id,
    title: book.title,
    language: languageTag(book.language),
  }
  if (book.scan_id) return <ScanReader {...about} scan={book.scan_id} />
  // Only the page of the book says where this one can be read.
  if (!mayRead(book)) redirect(`/book/${book.id}`)
  return (
    <main className={READER_FONTS}>
      <Reader {...about} original={readingPlace(book).address} />
    </main>
  )
}
