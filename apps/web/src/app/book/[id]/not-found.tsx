import Link from 'next/link'

export default function BookNotFound() {
  return (
    <p className="mx-auto w-full max-w-3xl px-gutter py-12">
      We don’t have this book.{' '}
      <Link href="/catalogue" className="link">
        Search the catalogue
      </Link>
    </p>
  )
}
