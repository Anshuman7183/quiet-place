import { z } from 'zod'

// These mirror the tables in supabase/migrations. Change both together.

export const hostStatusSchema = z.enum(['readable', 'eligible', 'link_only'])
export type HostStatus = z.infer<typeof hostStatusSchema>

export const personRoleSchema = z.enum([
  'author',
  'translator',
  'editor',
  'other',
])
export type PersonRole = z.infer<typeof personRoleSchema>

export const personSchema = z.object({
  id: z.int().positive(),
  name: z.string().min(1),
  // Negative years are BC, for example -347 for Plato.
  birth_year: z.int().nullable(),
  death_year: z.int().nullable(),
})
export type Person = z.infer<typeof personSchema>

export const genreSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
})
export type Genre = z.infer<typeof genreSchema>

// The search text and embedding columns are left out: no screen needs them.
export const bookSchema = z.object({
  id: z.int().positive(),
  title: z.string().min(1),
  language: z.string().min(2),
  release_date: z.iso.date().nullable(),
  rights: z.string(),
  summary: z.string().nullable(),
  summary_source: z.string().nullable(),
  reading_ease: z.number().nullable(),
  word_count: z.int().nonnegative().nullable(),
  popularity: z.int().nonnegative(),
  primary_genre: z.string().nullable(),
  host_status: hostStatusSchema,
  host_reason: z.string(),
  content_revision: z.string().nullable(),
})
export type Book = z.infer<typeof bookSchema>
