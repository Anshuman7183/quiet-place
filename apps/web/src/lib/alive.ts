import { describeCover, type Cover } from '@quiet-place/shared'
import { cacheLife } from 'next/cache'
import { readDatabase } from './supabase'
import { FIRST_YEAR, LAST_YEAR } from './time'
import { writersAnswerSchema } from './writers-answer'

/** A writer who was alive in the chosen year, with the cover of the most read book. */
export type AliveWriter = {
  id: number
  name: string
  birth: number
  death: number
  about: boolean // the years are not certain
  books: number
  cover: Cover
}
export type Alive = { total: number; writers: AliveWriter[] }

export const PAGE = 60

/** The year in an address. Anything else becomes 1890. */
export function parseYear(text: unknown): number {
  const year = /^-?\d{1,4}$/.test(String(text)) ? Number(text) : 1890
  return Math.min(Math.max(year, FIRST_YEAR), LAST_YEAR) || 1
}

/** Everybody who was alive in a year, 60 at a time, the most read ones first. */
export async function readAlive(year: number, page: number): Promise<Alive> {
  'use cache'
  cacheLife('weeks')
  const answer = writersAnswerSchema.parse(
    (await readDatabase('rpc/writers_alive', {
      year: String(year),
      page: String(page),
      page_size: String(PAGE),
    })) ?? { total: 0, writers: [] },
  )
  return {
    total: answer.total,
    writers: answer.writers.map(({ book, ...writer }) => ({
      ...writer,
      cover: describeCover({ ...book, author: writer.name }),
    })),
  }
}
