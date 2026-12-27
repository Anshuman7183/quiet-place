import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { waitForService } from './wait-for-service'

const fetchMock = vi.fn<typeof fetch>()
const fast = { giveUpAfterMs: 60, retryAfterMs: 5 }
const never = new AbortController().signal

beforeEach(() => vi.stubGlobal('fetch', fetchMock))
afterEach(() => {
  vi.unstubAllGlobals()
  fetchMock.mockReset()
})

describe('waitForService', () => {
  it('keeps asking until a sleeping service wakes up', async () => {
    fetchMock
      .mockRejectedValueOnce(new TypeError('asleep'))
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(Response.json({ status: 'ok' }))
    expect(await waitForService('https://ai.test/health', never, fast)).toBe(
      true,
    )
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  it('gives up on a service that stays down', async () => {
    fetchMock.mockRejectedValue(new TypeError('down'))
    expect(await waitForService('https://ai.test/health', never, fast)).toBe(
      false,
    )
  })

  it('does not ask at all once cancelled', async () => {
    expect(
      await waitForService('https://ai.test/health', AbortSignal.abort(), fast),
    ).toBe(false)
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
