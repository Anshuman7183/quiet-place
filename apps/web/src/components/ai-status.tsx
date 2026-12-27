'use client'

import { useEffect, useState } from 'react'
import { waitForService } from '@/lib/wait-for-service'
import { StatusLine } from './status-line'

const url = process.env.NEXT_PUBLIC_AI_SERVICE_URL

/** Runs in the browser, so a sleeping AI service never holds up the page. */
export function AiStatus() {
  const [state, setState] = useState<'checking' | 'waking' | 'working' | 'down'>(
    'checking',
  )

  useEffect(() => {
    if (!url) return
    const cancel = new AbortController()
    // An awake service answers well within three seconds.
    const slow = setTimeout(() => setState('waking'), 3_000)

    void waitForService(`${url}/health`, cancel.signal).then((up) => {
      clearTimeout(slow)
      if (!cancel.signal.aborted) setState(up ? 'working' : 'down')
    })

    return () => {
      clearTimeout(slow)
      cancel.abort()
    }
  }, [])

  if (!url) {
    return (
      <StatusLine name="AI service" tone="bad">
        Not set up yet
      </StatusLine>
    )
  }
  if (state === 'working') {
    return (
      <StatusLine name="AI service" tone="good">
        Working
      </StatusLine>
    )
  }
  if (state === 'down') {
    return (
      <StatusLine name="AI service" tone="bad">
        Not answering
      </StatusLine>
    )
  }
  return (
    <StatusLine name="AI service" tone="waiting">
      {state === 'waking' ? 'Waking up, about a minute' : 'Checking'}
    </StatusLine>
  )
}
