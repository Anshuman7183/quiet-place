import type { Metadata } from 'next'
import { MyShelf } from '@/components/my-shelf'

export const metadata: Metadata = { title: 'My shelf · Quiet Place' }

export default function ShelfPage() {
  return (
    <main className="frame pt-11 pb-band">
      <h1 className="text-title">My shelf</h1>
      <p className="mt-4 max-w-[60ch] text-soft">
        It is saved only on this device, in this browser. You need no account,
        and nobody else can see it. If you clear the data of your browser, it is
        gone.
      </p>
      <MyShelf />
    </main>
  )
}
