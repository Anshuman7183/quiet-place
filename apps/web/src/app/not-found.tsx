import type { Metadata } from 'next'
import { Notice } from '@/components/notice'

export const metadata: Metadata = { title: 'Page not found · Quiet Place' }

export default function NotFound() {
  return (
    <Notice
      title="There is no page here"
      text="The address may have a mistake in it."
      links={[
        ['/', 'Go to the first page'],
        ['/browse', 'Browse the books'],
      ]}
    />
  )
}
