import { beforeEach, describe, expect, it, vi } from 'vitest'
import { parseShelf, readShelf, toggleBook, writeShelf } from './my-shelf'

const kept = new Map<string, string>()

beforeEach(() => {
  kept.clear()
  vi.stubGlobal('localStorage', {
    getItem: (name: string) => kept.get(name) ?? null,
    setItem: (name: string, value: string) => kept.set(name, value),
    removeItem: (name: string) => kept.delete(name),
  })
})

describe('my shelf', () => {
  it('takes only real ids from what is stored', () => {
    expect(parseShelf('[84, 84, -1, 1.5, "7", null, 3000000000, 11]')).toEqual([
      84, 11,
    ])
    for (const odd of [null, '', 'x', '{}', '7'])
      expect(parseShelf(odd)).toEqual([])
  })

  it('puts the last book first, and takes a book off again', () => {
    toggleBook(84, 'Frankenstein')
    toggleBook(345, 'Dracula')
    expect(readShelf()).toEqual([345, 84])
    toggleBook(84, 'Frankenstein')
    expect(readShelf()).toEqual([345])
  })

  it('gives the same list as long as nothing changes', () => {
    writeShelf([1, 2])
    expect(readShelf()).toBe(readShelf())
  })

  it('knows when the browser blocks storage', () => {
    const blocked = () => {
      throw new Error('blocked')
    }
    vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked })
    expect(readShelf()).toBeNull()
    expect(writeShelf([1])).toBe(false)
    expect(() => toggleBook(1, 'A book')).not.toThrow()
  })
})
