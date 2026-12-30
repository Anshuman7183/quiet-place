import { describe, expect, it } from 'vitest'
import titles from '../../../../packages/shared/src/covers/hard-titles.json'
import {
  languageName,
  languageSlug,
  languageTag,
  lifeYears,
  ownLanguageName,
  readingPlace,
  shortCount,
} from './names'

describe('readingPlace', () => {
  it('links to the place that has the book', () => {
    expect(readingPlace({ id: 1342, scan_id: null }).address).toBe(
      'https://www.gutenberg.org/ebooks/1342',
    )
    expect(readingPlace({ id: 1000000007, scan_id: 'moon00grey' })).toEqual({
      name: 'Internet Archive',
      address: 'https://archive.org/details/moon00grey',
    })
  })
})

describe('lifeYears', () => {
  it('says only what is known', () => {
    expect(lifeYears(1775, 1817)).toBe('1775 to 1817')
    expect(lifeYears(-70, -19)).toBe('70 BC to 19 BC')
    expect(lifeYears(1850, null)).toBe('born 1850')
    expect(lifeYears(null, null)).toBe('')
    expect(lifeYears(-427, -347, true)).toBe('about 427 BC to 347 BC')
    expect(lifeYears(1340, null, true)).toBe('born about 1340')
    expect(lifeYears(null, null, true)).toBe('')
  })
})

describe('languageName', () => {
  it('names known codes and keeps the rest', () => {
    expect(languageName('fr')).toBe('French')
    expect(languageName('pra')).toBe('Prakrit')
    expect(languageName('!!')).toBe('!!')
  })

  // The codes in the catalogue that Intl doesn't know, on 30 December 2026.
  it.each(
    'alg fiu gem inc ine iro map mkh myn nah nai pra rmq roa sem sit sla smi wen'.split(
      ' ',
    ),
  )('has a name for %s', (code) => {
    expect(languageName(code)).toMatch(/^[A-Z][a-z]/)
  })
})

describe('languageTag', () => {
  it('gives the code that browsers know', () => {
    expect(languageTag('fr')).toBe('fr')
    expect(languageTag('chu')).toBe('cu')
    expect(languageTag('!!')).toBeUndefined()
  })
})

describe('shortCount', () => {
  it.each([
    [240, '240'],
    [9692, '9.7k'],
    [9999, '10k'],
    [35_089, '35k'],
  ])('%i becomes %s', (value, short) => {
    expect(shortCount(value)).toBe(short)
  })
})

describe('languageSlug', () => {
  it('is different for every language of the catalogue', () => {
    const all = new Set(titles.map(({ language }) => language))
    all.delete('gla') // the pipeline writes "gd" for it
    const codes = [...all]
    expect(codes.length).toBeGreaterThan(130)
    expect(new Set(codes.map(languageSlug)).size).toBe(codes.length)
    for (const code of codes) expect(languageSlug(code)).toMatch(/^[a-z-]+$/)
    expect(languageSlug('rmq')).toBe('calo')
  })
})

describe('ownLanguageName', () => {
  it('knows the bigger languages', () => {
    expect(ownLanguageName('fr')).toBe('français')
    expect(ownLanguageName('hi')).toBe('हिन्दी')
  })

  it('says nothing if it would only repeat the English name', () => {
    expect(ownLanguageName('en')).toBeNull()
    expect(ownLanguageName('nah')).toBeNull()
    expect(ownLanguageName('rmq')).toBeNull()
  })
})
