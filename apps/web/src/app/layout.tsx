import type { Metadata } from 'next'
import { Literata } from 'next/font/google'
import type { ReactNode } from 'react'
import './globals.css'

// A typeface drawn for reading books on screens. Next.js downloads it at build
// time and serves it from our own site.
const literata = Literata({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  axes: ['opsz'],
  variable: '--font-literata',
})

export const metadata: Metadata = {
  title: 'Quiet Place',
  description: 'A free library of public-domain books, now being built.',
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={literata.variable}>
      <body className="font-serif antialiased">{children}</body>
    </html>
  )
}
