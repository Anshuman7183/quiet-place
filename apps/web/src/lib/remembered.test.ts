import { afterEach, expect, it, vi } from 'vitest'
import { accessCode, consent } from './remembered'

afterEach(() => {
  accessCode.write(null)
  vi.unstubAllGlobals()
})

it('remembers a word in the browser and removes it again', () => {
  const kept = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (name: string) => kept.get(name) ?? null,
    setItem: (name: string, value: string) => kept.set(name, value),
    removeItem: (name: string) => kept.delete(name),
  })
  expect(accessCode.read()).toBeNull()
  accessCode.write('invented')
  expect(accessCode.read()).toBe('invented')
  expect(kept.size).toBe(1)
  expect(consent.read()).toBeNull()
  accessCode.write(null)
  expect(accessCode.read()).toBeNull()
  expect(kept.size).toBe(0)
})

it('works until the page is closed if the browser blocks storage', () => {
  const blocked = () => {
    throw new Error('blocked')
  }
  vi.stubGlobal('localStorage', {
    getItem: blocked,
    setItem: blocked,
    removeItem: blocked,
  })
  accessCode.write('invented')
  expect(accessCode.read()).toBe('invented')
  accessCode.write(null)
  expect(accessCode.read()).toBeNull()
})
