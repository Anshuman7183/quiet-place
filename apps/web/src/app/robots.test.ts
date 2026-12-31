import { beforeAll, describe, expect, it, vi } from 'vitest'
import robots from './robots'

vi.mock('../lib/famous', () => ({ readFamousIds: () => [1342] }))

let allow: string[]
let disallow: string[]
beforeAll(async () => {
  const { rules } = await robots()
  const rule = Array.isArray(rules) ? rules[0]! : rules
  allow = [rule.allow ?? []].flat()
  disallow = [rule.disallow ?? []].flat()
})

const fits = (address: string, path: string) =>
  path.endsWith('$') ? address === path.slice(0, -1) : address.startsWith(path)

/** Google's rule: the longest path that fits the address decides. */
function isAllowed(address: string): boolean {
  const longest = (paths: string[]) =>
    Math.max(
      -1,
      ...paths.filter((path) => fits(address, path)).map((path) => path.length),
    )
  return longest(allow) >= longest(disallow)
}

describe('robots', () => {
  it.each([
    '/',
    '/browse',
    '/free-comics',
    '/genre/poetry',
    '/language/french',
    '/author/68',
    '/time',
    '/book/1342', // a famous book
  ])('may open %s', (address) => {
    expect(isAllowed(address)).toBe(true)
  })

  it.each([
    '/browse?genre=poetry',
    '/browse?q=tagore&page=2',
    '/catalogue?q=tagore',
    '/api/suggestions?q=tagore',
    '/time?year=1600',
    '/book/13421',
    '/book/1342/read',
    '/api/text/1342',
    '/book/1000045804',
  ])('may not open %s', (address) => {
    expect(isAllowed(address)).toBe(false)
  })
})
