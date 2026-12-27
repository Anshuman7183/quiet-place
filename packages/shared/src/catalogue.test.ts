import { describe, expect, it } from 'vitest'
import { bookSchema, personSchema } from './catalogue'

const book = {
  id: 1,
  title: 'Test book',
  original_title: null,
  language: 'en',
  release_date: '2001-02-03',
  rights: 'Public domain in the USA.',
  summary: null,
  summary_source: null,
  reading_ease: 71.5,
  word_count: 1000,
  primary_genre: null,
  host_status: 'link_only',
  host_reason: 'Death year not known',
  content_revision: null,
}

describe('bookSchema', () => {
  it('accepts a complete row', () => {
    expect(bookSchema.parse(book)).toEqual(book)
  })

  it('rejects an unknown host status', () => {
    expect(
      bookSchema.safeParse({ ...book, host_status: 'maybe' }).success,
    ).toBe(false)
  })

  it('rejects a date that does not exist', () => {
    expect(
      bookSchema.safeParse({ ...book, release_date: '2001-02-30' }).success,
    ).toBe(false)
  })
})

describe('personSchema', () => {
  it('accepts BC years and missing years', () => {
    const plato = {
      id: 1,
      name: 'Plato',
      original_name: 'Plato',
      birth_year: -427,
      death_year: -347,
    }
    expect(personSchema.parse(plato)).toEqual(plato)
    expect(personSchema.safeParse({ ...plato, death_year: null }).success).toBe(
      true,
    )
  })
})
