import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  FIRST_LOOK,
  begunBooks,
  parseLook,
  parsePlaces,
  readPlace,
  savePlace,
} from './reading'

const kept = new Map<string, string>()
beforeEach(() => {
  kept.clear()
  vi.stubGlobal('localStorage', {
    getItem: (name: string) => kept.get(name) ?? null,
    setItem: (name: string, value: string) => kept.set(name, value),
  })
})

describe('the place in a book', () => {
  it('takes only real places from what is stored', () => {
    expect(
      parsePlaces(
        '{"84":{"block":5,"share":250,"at":9},"x":{"block":1,"at":1},"7":{"block":"1","at":1},"8":null}',
      ),
    ).toEqual({ 84: { block: 5, share: null, at: 9 } })
    for (const odd of [null, '', '[]', 'null', '7'])
      expect(parsePlaces(odd)).toEqual({})
  })

  it('is kept for each book, and only for the last 60', () => {
    for (let id = 1; id <= 70; id++)
      savePlace(id, { block: id, share: 10, at: id })
    expect(readPlace(70)?.block).toBe(70)
    expect(readPlace(10)).toBeUndefined()
  })

  it('puts the last book first, without the finished ones', () => {
    expect(
      begunBooks({
        1: { block: 1, share: 5, at: 1 },
        2: { block: 1, share: 100, at: 3 },
        3: { block: 1, share: null, at: 2 },
      }),
    ).toEqual([3, 1])
  })
})

describe('how somebody likes to read', () => {
  it('ignores what it does not know', () => {
    expect(parseLook('{"theme":"pink","size":900,"width":"wide"}')).toEqual({
      ...FIRST_LOOK,
      width: 'wide',
    })
    expect(parseLook('{"theme":"sepia","size":24}').theme).toBe('sepia')
  })
})
