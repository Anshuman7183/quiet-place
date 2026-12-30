import { describe, expect, it } from 'vitest'
import robots from './robots'

/** Google's rule: the longest path that the address starts with decides. */
function isAllowed(address: string): boolean {
  const { rules } = robots()
  const { allow, disallow } = Array.isArray(rules) ? rules[0]! : rules
  const longest = (paths: string | string[] = []) =>
    Math.max(
      -1,
      ...[paths]
        .flat()
        .filter((path) => address.startsWith(path))
        .map((path) => path.length),
    )
  return longest(allow) >= longest(disallow)
}

describe('robots', () => {
  it.each(['/', '/browse', '/free-comics'])('may open %s', (address) => {
    expect(isAllowed(address)).toBe(true)
  })

  it.each([
    '/browse?genre=poetry',
    '/browse?q=tagore&page=2',
    '/catalogue?q=tagore',
    '/api/suggestions?q=tagore',
    '/book/1342',
    '/book/1000045804',
  ])('may not open %s', (address) => {
    expect(isAllowed(address)).toBe(false)
  })
})
