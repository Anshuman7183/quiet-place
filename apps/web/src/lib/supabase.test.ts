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

it('asks one question at a time in a build', async () => {
  vi.stubEnv('NEXT_PHASE', 'phase-production-build')
  let finish: (answer: Response) => void = () => {}
  fetched
    .mockReturnValueOnce(new Promise((resolve) => (finish = resolve)))
    .mockResolvedValueOnce(Response.json([2]))
  const answers = Promise.all([
    readDatabase('books', {}),
    readDatabase('genres', {}),
  ])
  await vi.advanceTimersByTimeAsync(3_000)
  expect(fetched).toHaveBeenCalledTimes(1)
  finish(Response.json([1]))
  expect(await answers).toEqual([[1], [2]])
})

it('goes on in a build if a question never gets an answer', async () => {
  vi.stubEnv('NEXT_PHASE', 'phase-production-build')
  fetched
    .mockReturnValueOnce(new Promise(() => {}))
    .mockResolvedValueOnce(Response.json([2]))
  void readDatabase('books', {})
  const second = readDatabase('genres', {})
  await vi.advanceTimersByTimeAsync(5_000)
  expect(await second).toEqual([2])
})

it('asks a second time for a visitor if the first try fails at once', async () => {
  fetched
    .mockResolvedValueOnce(busy())
    .mockResolvedValueOnce(Response.json([1]))
  const answer = readDatabase('books', {})
  await vi.runAllTimersAsync()
  expect(await answer).toEqual([1])
})

it('does not let a visitor wait for a second try after a slow failure', async () => {
  fetched.mockImplementation(
    () => new Promise((resolve) => setTimeout(() => resolve(busy()), 3_000)),
  )
  const answer = expect(readDatabase('books', {})).rejects.toThrow(
    'answered 500',
  )
  await vi.runAllTimersAsync()
  await answer
  expect(fetched).toHaveBeenCalledTimes(1)
})
