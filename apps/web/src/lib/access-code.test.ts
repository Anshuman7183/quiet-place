import { afterEach, expect, it, vi } from 'vitest'
import { readAccessCode, writeAccessCode } from './access-code'

afterEach(() => {
  writeAccessCode(null)
  vi.unstubAllGlobals()
})

it('remembers a code in the browser and removes it again', () => {
  const kept = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (name: string) => kept.get(name) ?? null,
    setItem: (name: string, value: string) => kept.set(name, value),
    removeItem: (name: string) => kept.delete(name),
  })
  expect(readAccessCode()).toBeNull()
  writeAccessCode('invented')
  expect(readAccessCode()).toBe('invented')
  expect(kept.size).toBe(1)
  writeAccessCode(null)
  expect(readAccessCode()).toBeNull()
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
  writeAccessCode('invented')
  expect(readAccessCode()).toBe('invented')
  writeAccessCode(null)
  expect(readAccessCode()).toBeNull()
})
