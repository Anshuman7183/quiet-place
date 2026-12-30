import { describe, expect, it } from 'vitest'
import { browseLink, databasePages, pageCount, parseSearch } from './browse'

describe('parseSearch', () => {
  it('reads every part of the address', () => {
    expect(
      parseSearch({
        q: ' tagore ',
        genre: ['poetry', 'drama'],
        language: 'en',
        lived: '1800s',
        printed: ['1700s', '1700s'],
        place: 'archive',
        ease: 'easy',
        summary: 'yes',
        famous: 'yes',
        adult: 'yes',
        view: 'shelf',
        sort: 'oldest',
        page: '3',
      }),
    ).toEqual({
      query: 'tagore',
      genres: ['poetry', 'drama'],
      languages: ['en'],
      lived: ['1800s'],
      printed: ['1700s'],
      places: ['archive'],
      ease: ['easy'],
      summary: true,
      famous: true,
      adult: true,
      view: 'shelf',
      sort: 'oldest',
      page: 3,
    })
  })

  it('ignores options that do not exist', () => {
    const search = parseSearch({
      genre: ['poetry},{', 'x'.repeat(50)],
      lived: '2500s',
      place: 'constructor',
      sort: 'random',
    })
    expect(browseLink(search)).toBe('/browse')
  })

  it('still understands old links', () => {
    expect(parseSearch({ readable: 'yes' }).places).toEqual(['quiet-place'])
  })

  it.each(['0', '-1', '1.5', 'x', '501', undefined])(
    'treats page %s as page 1',
    (page) => {
      expect(parseSearch({ page }).page).toBe(1)
    },
  )

  it('shortens a very long search', () => {
    expect(parseSearch({ q: 'a'.repeat(5000) }).query).toHaveLength(100)
  })
})

describe('browseLink', () => {
  const search = parseSearch({
    q: 'sea',
    language: ['fr', 'de'],
    sort: 'title',
    view: 'shelf',
    page: '4',
  })

  it('gives the same search back', () => {
    const link = browseLink(search, search)
    expect(link).toBe(
      '/browse?q=sea&language=fr&language=de&view=shelf&sort=title&page=4',
    )
  })

  it('starts at the first page after a change', () => {
    expect(browseLink(search, { languages: [], view: 'covers' })).toBe(
      '/browse?q=sea&sort=title',
    )
  })
})

describe('pageCount', () => {
  it('counts 20 covers or 40 spines as a page', () => {
    expect(pageCount(parseSearch({}), 41)).toBe(3)
    expect(pageCount(parseSearch({ view: 'shelf' }), 41)).toBe(2)
    expect(pageCount(parseSearch({}), 229_748)).toBe(500)
  })

  it('asks the database for the right books', () => {
    expect(databasePages(parseSearch({ page: '3' }))).toEqual([3])
    expect(databasePages(parseSearch({ page: '3', view: 'shelf' }))).toEqual([
      5, 6,
    ])
  })
})
