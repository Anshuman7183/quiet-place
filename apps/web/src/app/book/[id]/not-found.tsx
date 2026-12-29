import Link from 'next/link'

export default function BookNotFound() {
  return (
    <p className="mx-auto max-w-3xl px-6 py-12 sm:px-10">
      We don’t have this book.{' '}
      <Link href="/catalogue" className="underline underline-offset-4">
        Search the catalogue
      </Link>
    </p>
  )
}
