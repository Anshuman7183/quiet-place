'use client'

import { Notice } from '@/components/notice'

/** The database did not answer in time. */
export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <Notice
      title="We can’t reach the shelf right now"
      text="The catalogue is not answering. It is usually back within a minute."
      links={[['/browse', 'Browse the books']]}
    >
      <button
        type="button"
        onClick={() => retry()}
        className="button button-full"
      >
        Try again
      </button>
    </Notice>
  )
}
