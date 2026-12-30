import Link from 'next/link'

export default function BookNotFound() {
  return (
    <div className="mx-auto w-full max-w-310 px-gutter py-band">
      <h1 className="text-title">This book is not on our shelves</h1>
      <p className="mt-5 max-w-[50ch] text-lead text-soft">
        The address may have a mistake in it, or the book has left the library.
      </p>
      <Link href="/browse" className="mt-7 button button-full">
        Look for another book
      </Link>
    </div>
  )
}
