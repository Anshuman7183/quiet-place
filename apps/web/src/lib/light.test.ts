import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LIGHT_SCRIPT, changeLight, lightAt } from './light'

const page: { dataset: { light?: string } } = { dataset: {} }
const stored = new Map<string, string>()
const storage = {
  getItem: (name: string) => stored.get(name) ?? null,
  setItem: (name: string, value: string) => stored.set(name, value),
  removeItem: (name: string) => stored.delete(name),
}
const openPage = () => {
  page.dataset = {}
  new Function(LIGHT_SCRIPT)()
  return page.dataset.light
}

beforeEach(() => {
  stored.clear()
  vi.useFakeTimers()
  vi.stubGlobal('document', { documentElement: page })
  vi.stubGlobal('localStorage', storage)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('the light', () => {
  it.each([
    [0, 'night'],
    [5, 'night'],
    [6, 'day'],
    [16, 'day'],
    [17, 'evening'],
    [20, 'evening'],
    [21, 'night'],
    [23, 'night'],
  ])('at %i o’clock is %s', (hour, light) => {
    expect(lightAt(hour)).toBe(light)
  })

  it('is the same in the script that runs before the first paint', () => {
    for (let hour = 0; hour < 24; hour++) {
      vi.setSystemTime(new Date(2027, 0, 1, hour))
      expect(openPage()).toBe(lightAt(hour))
    }
  })

  it('goes round, and the choice is still there on the next page', () => {
    vi.setSystemTime(new Date(2027, 0, 1, 12))
    expect(openPage()).toBe('day')
    changeLight()
    expect(openPage()).toBe('evening')
    changeLight()
    expect(openPage()).toBe('night')
  })

  it('follows the clock again after the light of the hour was chosen', () => {
    vi.setSystemTime(new Date(2027, 0, 1, 12))
    openPage()
    changeLight()
    changeLight()
    changeLight()
    vi.setSystemTime(new Date(2027, 0, 1, 18))
    expect(openPage()).toBe('evening')
  })

  it('ignores a choice that does not exist', () => {
    vi.setSystemTime(new Date(2027, 0, 1, 12))
    stored.set('light', 'disco')
    expect(openPage()).toBe('day')
  })

  it('works when the browser forbids storage', () => {
    vi.setSystemTime(new Date(2027, 0, 1, 12))
    vi.stubGlobal('localStorage', undefined)
    expect(openPage()).toBe('day')
    changeLight()
    expect(page.dataset.light).toBe('evening')
  })
})
