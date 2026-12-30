import Link from 'next/link'
import type { ReactNode } from 'react'

/** A whole page that says what went wrong and where to go next. */
export function Notice(props: {
  title: string
  text: string
  children?: ReactNode // a button that comes first
  links: [address: string, words: string][]
}) {
  return (
    <main className="frame py-band">
      <h1 className="text-title">{props.title}</h1>
      <p className="mt-5 max-w-[50ch] text-lead text-soft">{props.text}</p>
      <p className="mt-7 flex flex-wrap gap-3">
        {props.children}
        {props.links.map(([address, words], index) => (
          <Link
            key={address}
            href={address}
            className={
              index === 0 && !props.children ? 'button button-full' : 'button'
            }
          >
            {words}
          </Link>
        ))}
      </p>
    </main>
  )
}
