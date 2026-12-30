import Link from 'next/link'

export default function Home() {
  return (
    <main className="px-gutter py-[clamp(90px,16vh,190px)]">
      <h1 className="text-hero">
        Quiet <span className="block pl-[0.9em] italic">Place</span>
      </h1>
      <p className="mt-9 max-w-[37ch] text-lead text-soft">
        A free library of public-domain books, now being built.
      </p>
      <Link href="/catalogue" className="mt-7 button button-full">
        See the catalogue
      </Link>
    </main>
  )
}
