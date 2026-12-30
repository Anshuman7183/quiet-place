import { describe, expect, it } from 'vitest'
import {
  LINE,
  ageIn,
  livedAtTheSameTime,
  placeOf,
  rowsOf,
  wasAlive,
  yearAt,
} from './time'

const austen = { birth: 1775, death: 1817 }
const plato = { birth: -428, death: -347 }

describe('the line of years', () => {
  it('starts at 600 BC and ends in 1950', () => {
    expect(placeOf(-600)).toBe(0)
    expect(placeOf(-2000)).toBe(0)
    expect(placeOf(1950)).toBe(LINE)
    expect(placeOf(2020)).toBe(LINE)
  })

  it('goes back to the same year', () => {
    for (const year of [-428, -1, 5, 1066, 1599, 1775, 1890, 1949])
      expect(yearAt(placeOf(year))).toBe(year)
  })

  it('knows no year 0', () => {
    expect(yearAt(placeOf(0))).toBe(1)
  })
})

describe('a life', () => {
  it('includes the years of birth and death', () => {
    expect([1774, 1775, 1817, 1818].map((y) => wasAlive(austen, y))).toEqual([
      false,
      true,
      true,
      false,
    ])
    expect(wasAlive(plato, -400)).toBe(true)
  })

  it('has an age, also across the start of our years', () => {
    expect(ageIn(austen, 1800)).toBe(25)
    expect(ageIn(plato, -400)).toBe(28)
    // Ovid was born in 43 BC and died in AD 17, at 59.
    expect(ageIn({ birth: -43, death: 17 }, 17)).toBe(59)
  })
})

describe('rowsOf', () => {
  it('puts two lives in one row only if they do not touch', () => {
    const later = { birth: 1850, death: 1900 }
    expect(rowsOf([austen, { birth: 1800, death: 1870 }, later])).toEqual([
      0, 1, 0,
    ])
  })
})

describe('livedAtTheSameTime', () => {
  it('prefers people with many years together', () => {
    const scott = { name: 'Scott', birth: 1771, death: 1832 }
    const byron = { name: 'Byron', birth: 1788, death: 1824 }
    const twain = { name: 'Twain', birth: 1835, death: 1910 }
    const names = livedAtTheSameTime(austen, [twain, byron, scott], 3)
    expect(names.map(({ name }) => name)).toEqual(['Scott', 'Byron'])
  })
})
