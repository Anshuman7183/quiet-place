import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { checkDatabase } from './database'

const fetchMock = vi.fn<typeof fetch>()

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock)
  vi.stubEnv('SUPABASE_URL', 'https://db.test')
  vi.stubEnv('SUPABASE_PUBLISHABLE_KEY', 'test-key')
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  fetchMock.mockReset()
})

describe('checkDatabase', () => {
  it('is working when the books table answers, even with no rows', async () => {
    fetchMock.mockResolvedValue(Response.json([]))
    expect(await checkDatabase()).toBe('working')
    expect(fetchMock).toHaveBeenCalledWith(
      'https://db.test/rest/v1/books?select=id&limit=1',
      expect.objectContaining({ headers: { apikey: 'test-key' } }),
    )
  })

  it('is down when access is refused', async () => {
    fetchMock.mockResolvedValue(
      Response.json({ message: 'no' }, { status: 401 }),
    )
    expect(await checkDatabase()).toBe('down')
  })

  it('is down when the network fails', async () => {
    fetchMock.mockRejectedValue(new TypeError('failed'))
    expect(await checkDatabase()).toBe('down')
  })

  it('says so when the settings are missing', async () => {
    vi.stubEnv('SUPABASE_URL', '')
    expect(await checkDatabase()).toBe('not-set-up')
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
