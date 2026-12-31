import { describe, expect, it } from 'vitest'
import { cutPassages, findPassages, wordsOf } from './find-passages'
import type { Block, Part } from './format'

const filler = 'Nothing much was said about the weather that day. '.repeat(16)
const text = (words: string): Block => ({ kind: 'text', runs: [words] })
const heading = (words: string): Block => ({ kind: 'heading', runs: [words] })
const book: Part[] = [
  {
    first: 0,
    blocks: [
      heading('One'),
      text(`Queequeg, a harpooner, came in. ${filler}`),
      text(`The captain had a leg of whale bone. ${filler}`),
      text(filler),
    ],
  },
  {
    first: 4,
    blocks: [
      heading('Two'),
      {
        kind: 'text',
        runs: ['The ', ['whales', 'i'], ` were gone. ${filler}`],
      },
      text(`Queequeg and Queequeg and Queequeg died. ${filler}`),
      { kind: 'row', cells: [['tea'], ['two shillings']] },
    ],
  },
]
const firsts = (question: string, until?: number, howMany?: number) =>
  findPassages(question, cutPassages(book, until), howMany).map((p) => p.first)

describe('cutPassages', () => {
  it('covers every block once, and begins anew with a part', () => {
    const passages = cutPassages(book)
    expect(passages.map(({ first, last }) => [first, last])).toEqual([
      [0, 1],
      [2, 2],
      [3, 3],
      [4, 5],
      [6, 6],
      [7, 7],
    ])
    expect(passages.at(-1)?.text).toBe('tea two shillings')
  })

  it('has nothing after the place of the reader', () => {
    const passages = cutPassages(book, 5)
    expect(passages.at(-1)?.last).toBe(5)
    expect(JSON.stringify(passages)).not.toContain('died')
    expect(cutPassages(book, 0)).toEqual([{ first: 0, last: 0, text: 'One' }])
  })
})

describe('findPassages', () => {
  it('puts the best passage first and finds other forms of a word', () => {
    expect(firsts('What was the leg of the captain made of?')).toEqual([2])
    expect(firsts('whaling').sort()).toEqual([2, 4])
  })

  it('never finds what comes later', () => {
    expect(firsts('Does Queequeg die?')).toEqual([6, 0])
    expect(firsts('Does Queequeg die?', 5)).toEqual([0])
  })

  it('always takes the place where the rarest word comes first', () => {
    expect(firsts('Who is Queequeg?', undefined, 1)).toEqual([0])
  })

  it('finds nothing for words that are not there, or say nothing', () => {
    expect(firsts('submarine')).toEqual([])
    expect(firsts('What did she say?')).toEqual([])
    expect(findPassages('whale', [])).toEqual([])
  })
})

describe('wordsOf', () => {
  it('works for other scripts', () => {
    expect(wordsOf('Où est l’Éléphant?')).toEqual([
      'ou',
      'est',
      'l',
      'elephant',
    ])
    expect(wordsOf('हिन्दी किताब')).toEqual(['हिन्दी', 'किताब'])
    expect(wordsOf('道德經')).toEqual(['道德', '德經'])
  })
})
