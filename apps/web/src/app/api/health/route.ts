import { connection } from 'next/server'
import { checkDatabase } from '@/lib/database'

/** For the scheduled health check: 200 if the site can read the database. */
export async function GET() {
  await connection()
  const database = await checkDatabase()
  return Response.json(
    { database },
    { status: database === 'working' ? 200 : 503 },
  )
}
