import { connection } from 'next/server'
import { checkDatabase } from '@/lib/database'
import { StatusLine } from './status-line'

export async function DatabaseStatus() {
  // Check on every visit, not once at build time.
  await connection()
  const state = await checkDatabase()

  if (state === 'working') {
    return (
      <StatusLine name="Database" tone="good">
        Working
      </StatusLine>
    )
  }
  return (
    <StatusLine name="Database" tone="bad">
      {state === 'down' ? 'Not answering' : 'Not set up yet'}
    </StatusLine>
  )
}
