import { connection } from 'next/server'
import { checkDatabase } from '@/lib/database'

/**
 * 200 if the site can read the database. Vercel asks four times a day (vercel.json),
 * so that Supabase does not pause the project, and so does the health check on GitHub.
 */
export async function GET() {
  await connection()
  const database = await checkDatabase()
  return Response.json(
    { database },
    { status: database === 'working' ? 200 : 503 },
  )
}
