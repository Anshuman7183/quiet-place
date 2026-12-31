import type { End, Part } from './format'

/** Why a text did not come. "gone" means that this book has no text for us. */
export type Problem = 'gone' | 'busy' | 'broken'

/**
 * Reads a book from our server, and gives each part away as soon as it is here. The
 * second and third try have an address of their own, past a broken copy in a cache.
 */
export async function readLines(
  id: number,
  attempt: number,
  signal: AbortSignal,
  onPart: (part: Part) => void,
): Promise<End | Problem> {
  try {
    const answer = await fetch(
      `/api/text/${id}${attempt > 0 ? `?try=${Math.min(attempt, 3)}` : ''}`,
      { signal },
    )
    if (answer.status === 429) return 'busy'
    if (answer.status === 404) return 'gone'
    if (!answer.ok || !answer.body) return 'broken'
    const reader = answer.body.pipeThrough(new TextDecoderStream()).getReader()
    let rest = ''
    for (;;) {
      const { done, value } = await reader.read()
      if (done) return 'broken' // without a last line
      const lines = (rest + value).split('\n')
      rest = lines.pop() ?? ''
      for (const line of lines) {
        const found = JSON.parse(line) as Part | End
        if ('parts' in found) return found
        onPart(found)
      }
    }
  } catch {
    return 'broken'
  }
}
