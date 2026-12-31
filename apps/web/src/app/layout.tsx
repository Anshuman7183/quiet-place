import type { Metadata } from 'next'
import { Instrument_Sans, Literata } from 'next/font/google'
import type { ReactNode } from 'react'
import { ShelfNote } from '@/components/my-shelf/shelf-note'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { LIGHT_SCRIPT } from '@/lib/light'
import './globals.css'

// Literata was drawn for reading books on screens, and has the titles here. The
// interface is in Instrument Sans. Next.js downloads both at build time and
// serves them from our own site.
const literata = Literata({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  axes: ['opsz'],
  variable: '--font-literata',
})
const instrument = Instrument_Sans({
  subsets: ['latin'],
  variable: '--font-instrument',
})

export const metadata: Metadata = {
  title: 'Quiet Place',
  description: 'A free library of public-domain books, now being built.',
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // The script adds an attribute that the server doesn't know about.
    <html
      lang="en"
      className={`${literata.variable} ${instrument.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: LIGHT_SCRIPT }} />
      </head>
      <body>
        <SiteHeader />
        <div id="content" tabIndex={-1} className="outline-none">
          {children}
        </div>
        <SiteFooter />
        <ShelfNote />
      </body>
    </html>
  )
}
