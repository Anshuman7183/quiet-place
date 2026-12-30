import type { Metadata } from 'next'
import { Suspense } from 'react'
import { AiStatus } from '@/components/ai-status'
import { DatabaseStatus } from '@/components/database-status'
import { StatusLine } from '@/components/status-line'

export const metadata: Metadata = { title: 'Status · Quiet Place' }

export default function StatusPage() {
  return (
    <main className="mx-auto max-w-310 px-gutter py-band">
      <h1 className="text-title">Status</h1>
      <p className="mt-4 max-w-[56ch] text-lead text-soft">
        Quiet Place runs on two services. This page asks both of them now.
      </p>
      <dl className="mt-10 max-w-xl divide-y divide-line border-y border-line">
        <Suspense
          fallback={
            <StatusLine name="Database" tone="waiting">
              Checking
            </StatusLine>
          }
        >
          <DatabaseStatus />
        </Suspense>
        <AiStatus />
      </dl>
      <p className="mt-6 max-w-[56ch] text-small text-soft">
        The AI service sleeps when nobody uses it, and then needs about a minute
        to wake up. Search and books work without it.
      </p>
    </main>
  )
}
