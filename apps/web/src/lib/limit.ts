const MOST_VISITORS = 1000

/**
 * How many different things one visitor may ask for in a minute. It counts in the
 * memory of this server, so it is a brake and not a wall.
 */
export function limitPerMinute(most: number) {
  const visitors = new Map<string, Map<string, number>>()
  return (visitor: string, thing: string, now = Date.now()): boolean => {
    const lately = new Map(
      [...(visitors.get(visitor) ?? [])].filter(
        ([, time]) => now - time < 60_000,
      ),
    )
    if (!lately.has(thing) && lately.size >= most) return false
    if (visitors.size >= MOST_VISITORS) visitors.clear()
    visitors.set(visitor, lately.set(thing, now))
    return true
  }
}
