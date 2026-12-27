import Link from 'next/link'
import { Suspense } from 'react'
import { AiStatus } from '@/components/ai-status'
import { DatabaseStatus } from '@/components/database-status'
import { StatusLine } from '@/components/status-line'

export default function Home() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-5xl flex-col px-6 sm:px-10">
      <main className="flex flex-1 flex-col justify-center py-20">
        <h1 className="text-[clamp(3.75rem,15vw,10rem)] leading-[0.9] font-light tracking-[-0.045em]">
          Quiet <span className="block pl-[0.9em] italic">Place</span>
        </h1>
        <p className="mt-10 max-w-[34ch] text-lg leading-relaxed text-pretty text-muted sm:text-xl">
          A free library of public-domain books, now being built.
        </p>
        <Link
          href="/catalogue"
          className="mt-6 self-start text-lg text-leaf underline decoration-1 underline-offset-4"
        >
          See the catalogue
        </Link>
      </main>

      <footer className="border-t border-muted/30 py-6">
        <h2 className="sr-only">Service status</h2>
        <dl className="flex flex-col gap-x-10 gap-y-2 sm:flex-row">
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
      </footer>
    </div>
  )
}
