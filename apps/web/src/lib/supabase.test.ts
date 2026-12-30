import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { readDatabase } from './supabase'

const busy = () => new Response('', { status: 500 })
const fetched = vi.fn<() => Promise<Response>>()

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('fetch', fetched.mockReset())
  vi.stubEnv('SUPABASE_URL', 'https://db.test')
  vi.stubEnv('SUPABASE_PUBLISHABLE_KEY', 'test')
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

it('tries again in a build when the database is busy', async () => {
  vi.stubEnv('NEXT_PHASE', 'phase-production-build')
  fetched
    .mockResolvedValueOnce(busy())
    .mockResolvedValueOnce(Response.json([1]))
  const answer = readDatabase('books', {})
  await vi.runAllTimersAsync()
  expect(await answer).toEqual([1])
})

it('does not let a visitor wait for a second try', async () => {
  fetched.mockResolvedValue(busy())
  await expect(readDatabase('books', {})).rejects.toThrow('answered 500')
  expect(fetched).toHaveBeenCalledTimes(1)
})
