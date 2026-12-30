import Link from 'next/link'
import type { ReactNode } from 'react'

type PartProps = {
  title: string
  text?: string
  links?: [address: string, words: string][]
}

/** One part of a page: a title, a few words, and what belongs to it. */
export function Part(
  props: PartProps & { id?: string; className?: string; children: ReactNode },
) {
  return (
    <section
      id={props.id}
      className={`later px-gutter py-band ${props.className ?? ''}`}
    >
      <div className="mx-auto max-w-310">
        <PartTitle {...props} />
        {props.children}
      </div>
    </section>
  )
}

export function PartTitle({ title, text, links = [] }: PartProps) {
  return (
    <div className="mb-[clamp(24px,3vw,40px)] flex flex-wrap items-end gap-x-7 gap-y-3.5">
      <div className="flex-[1_1_300px]">
        <h2 className="text-part">{title}</h2>
        {text && <p className="mt-2.5 max-w-[56ch] text-soft">{text}</p>}
      </div>
      {links.map(([address, words]) => (
        <Link key={address} href={address} className="button">
          {words}
        </Link>
      ))}
    </div>
  )
}
