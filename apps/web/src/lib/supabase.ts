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

  const query = new URLSearchParams(params)
  const response = await fetch(`${url}/rest/v1/${path}?${query}`, {
    headers: { apikey: key },
    // The search may take 8 seconds, everything else 3.
    signal: AbortSignal.timeout(9_000),
  })
  if (!response.ok) throw new Error(`Database answered ${response.status}`)
  return response.json()
}
