import { z } from 'zod'

// These mirror the tables in supabase/migrations. Change both together.

export const hostStatusSchema = z.enum(['readable', 'eligible', 'link_only'])
export type HostStatus = z.infer<typeof hostStatusSchema>

export const personRoleSchema = z.enum([
  'author',
  'translator',
  'editor',
  'contributor',
  'other',
])
export type PersonRole = z.infer<typeof personRoleSchema>

export const personSchema = z.object({
  id: z.int().positive(),
  name: z.string().min(1),
  original_name: z.string().min(1),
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

// The search and embedding columns are left out: no screen needs them.
export const bookSchema = z.object({
  id: z.int().positive(),
  title: z.string().min(1),
  original_title: z.string().nullable(),
  language: z.string().min(2),
  release_date: z.iso.date().nullable(),
  rights: z.string(),
  summary: z.string().nullable(),
  // "gutenberg_automatic" means a machine wrote it, and the site must say so.
  summary_source: z.enum(['gutenberg', 'gutenberg_automatic']).nullable(),
  reading_ease: z.number().nullable(),
  word_count: z.int().nonnegative().nullable(),
  primary_genre: z.string().nullable(),
  host_status: hostStatusSchema,
  host_reason: z.string(),
  content_revision: z.string().nullable(),
})
export type Book = z.infer<typeof bookSchema>

/** One row from the search_books function. */
export const searchResultSchema = bookSchema
  .pick({
    id: true,
    title: true,
    language: true,
    primary_genre: true,
    host_status: true,
  })
  .extend({
    authors: z.array(z.string()),
    popularity: z.int().nonnegative(),
  })
export type SearchResult = z.infer<typeof searchResultSchema>

const countsByName = z.record(z.string(), z.int().nonnegative())

/** The one row in catalogue_stats, written by the pipeline. */
export const catalogueStatsSchema = z.object({
  counts: z.object({
    books: z.int().nonnegative(),
    genres: countsByName,
    languages: countsByName,
    host_status: countsByName,
  }),
  updated_at: z.string(),
})
export type CatalogueStats = z.infer<typeof catalogueStatsSchema>
