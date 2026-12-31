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
  if (process.env.NEXT_PHASE !== 'phase-production-build')
    return askTwice(address, key)
  // A build can wait longer, and must not fail only because the small database is
  // busy for a moment.
  // One question at a time. While a build asked everything at once, visitors had
  // to wait up to 10 seconds for a search. But Next.js never answers a question that
  // belongs to the moving part of a page, so the next one waits 4 seconds at most.
  const answer = lastOfBuild.then(() => askPatiently(address, key))
  lastOfBuild = Promise.race([
    answer.catch(() => null),
    lastOfBuild.then(() => new Promise((next) => setTimeout(next, 4_000))),
  ])
  return answer
}

/**
 * For a visitor. A question that fails at once gets a second try, because the free
 * database sometimes refuses for a moment. After a slow failure nobody waits again.
 */
async function askTwice(address: string, key: string): Promise<unknown> {
  const start = Date.now()
  try {
    return await ask(address, key)
  } catch (error) {
    if (Date.now() - start > 2_000) throw error
    await new Promise((resolve) => setTimeout(resolve, 500))
    return ask(address, key)
  }
}

let lastOfBuild: Promise<unknown> = Promise.resolve()

async function askPatiently(address: string, key: string): Promise<unknown> {
  for (let triesLeft = 4; ; triesLeft--) {
    try {
      return await ask(address, key)
    } catch (error) {
      if (triesLeft === 0) throw error
      await new Promise((resolve) => setTimeout(resolve, 3_000))
    }
  }
}

/** Runs a function that writes. A visitor may only count a question for Google. */
export async function changeDatabase(path: string): Promise<unknown> {
  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_PUBLISHABLE_KEY
  if (!url || !key) return null
  return ask(`${url}/rest/v1/${path}`, key, 'POST')
}

async function ask(
  address: string,
  key: string,
  method = 'GET',
): Promise<unknown> {
  const response = await fetch(address, {
    method,
    headers: { apikey: key },
    // The search may take 8 seconds, everything else 3.
    signal: AbortSignal.timeout(9_000),
  })
  if (!response.ok) throw new Error(`Database answered ${response.status}`)
  return response.json()
}
