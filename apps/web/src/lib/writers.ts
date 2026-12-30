import { cacheLife } from 'next/cache'
import { writersAnswerSchema, type AliveRow } from './writers-answer'
import { readDatabase } from './supabase'

export type Writer = AliveRow

const WRITERS = 150

/** The most read writers whose years are certain, in the order of their births. */
export async function readWriters(): Promise<Writer[]> {
  'use cache' // the home page and all book pages share one answer
  cacheLife('days')
  const answer = await readDatabase('rpc/writers_alive', {
    page_size: String(WRITERS),
  })
  if (answer === null) return []
  return writersAnswerSchema
    .parse(answer)
    .writers.sort((a, b) => a.birth - b.birth || a.death - b.death)
}
