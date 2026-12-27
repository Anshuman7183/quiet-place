/**
 * Asks a service until it answers, because Render needs about a minute to wake
 * a sleeping one. Returns false if it stays silent or the caller cancels.
 */
export async function waitForService(
  url: string,
  cancel: AbortSignal,
  { giveUpAfterMs = 90_000, retryAfterMs = 5_000 } = {},
): Promise<boolean> {
  const stop = AbortSignal.any([cancel, AbortSignal.timeout(giveUpAfterMs)])

  while (!stop.aborted) {
    try {
      const response = await fetch(url, { signal: stop, cache: 'no-store' })
      if (response.ok) return true
    } catch {
      // Still waking up, or cancelled. The loop decides which.
    }
    await new Promise((resolve) => setTimeout(resolve, retryAfterMs))
  }
  return false
}
