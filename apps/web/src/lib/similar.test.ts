import { describe, expect, it } from 'vitest'
import { pick } from './similar'

const book = (id: number, title: string, ...authors: string[]) => ({
  id,
  title,
  authors,
  language: 'en',
  primary_genre: 'adventure',
})
const picked = (books: ReturnType<typeof book>[]) =>
  pick(
    book(1, 'Moby Dick; Or, The Whale', 'Herman Melville'),
    books.map((other) => ({ book: other, reason: 'Also Adventure' })),
  ).map(({ book: other }) => other.id)

describe('pick', () => {
  it('leaves out the book, its editions and its writer', () => {
    expect(
      picked([
        book(1, 'Moby Dick; Or, The Whale', 'Herman Melville'),
        book(2, 'Moby-Dick', 'Somebody Else'),
        book(3, 'Typee', 'Herman Melville'),
        book(4, 'Treasure Island', 'Robert Louis Stevenson'),
      ]),
    ).toEqual([4])
  })

  it('takes at most two books by one writer', () => {
    const verne = [5, 6, 7].map((id) => book(id, `Voyage ${id}`, 'Jules Verne'))
    expect(picked(verne)).toEqual([5, 6])
  })

  it('takes many books without a writer', () => {
    expect(
      picked([book(8, 'Sagas'), book(9, 'Tales'), book(10, 'Myths')]),
    ).toEqual([8, 9, 10])
  })

  it('shows each title once', () => {
    const editions = [11, 12].map((id) => book(id, 'Kim', `Editor ${id}`))
    expect(picked(editions)).toEqual([11])
  })
})
