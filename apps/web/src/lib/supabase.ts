/**
 * Reads from Supabase's Data API with the public key. Row-level security limits
 * that key to reading the catalogue. Returns null if the settings are missing.
 */
export async function readDatabase(
  path: string,
  params: Record<string, string>,
): Promise<unknown> {
  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_PUBLISHABLE_KEY
  if (!url || !key) return null

  const address = `${url}/rest/v1/${path}?${new URLSearchParams(params)}`
  // A visitor should not wait longer. But a build can, and must not fail only
  // because the small database is busy for a moment.
  const isBuild = process.env.NEXT_PHASE === 'phase-production-build'
  for (let triesLeft = isBuild ? 4 : 0; ; triesLeft--) {
    try {
      return await ask(address, key)
    } catch (error) {
      if (triesLeft === 0) throw error
      await new Promise((resolve) => setTimeout(resolve, 3_000))
    }
  }
}

async function ask(address: string, key: string): Promise<unknown> {
  const response = await fetch(address, {
    headers: { apikey: key },
    // The search may take 8 seconds, everything else 3.
    signal: AbortSignal.timeout(9_000),
  })
  if (!response.ok) throw new Error(`Database answered ${response.status}`)
  return response.json()
}
