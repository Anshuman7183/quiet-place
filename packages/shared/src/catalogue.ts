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
  // Only if Gutenberg writes the name in another way.
  original_name: z.string().min(1).nullable(),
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
  source: z.enum(['gutenberg', 'open_library']),
  source_id: z.string().min(1),
  release_date: z.iso.date().nullable(),
  rights: z.string().nullable(),
  summary: z.string().nullable(),
  // "gutenberg_automatic" means a machine wrote it, and the site must say so.
  summary_source: z
    .enum(['gutenberg', 'gutenberg_automatic', 'open_library'])
    .nullable(),
  subjects: z.string().nullable(),
  reading_ease: z.number().nullable(),
  word_count: z.int().nonnegative().nullable(),
  primary_genre: z.string().nullable(),
  host_status: hostStatusSchema,
  host_reason: z.string().nullable(),
  content_revision: z.string().nullable(),
  // Only for books from Open Library: archive.org/details/<scan_id>.
  scan_id: z.string().nullable(),
  print_year: z.int().nullable(),
})
export type Book = z.infer<typeof bookSchema>

/** One book in the answer of the search_books function. */
export const searchResultSchema = bookSchema
  .pick({
    id: true,
    title: true,
    language: true,
    primary_genre: true,
    host_status: true,
    source: true,
    scan_id: true,
    print_year: true,
  })
  .extend({
    authors: z.array(z.string()),
    popularity: z.int().nonnegative(),
    is_similar: z.boolean(),
    is_adult: z.boolean(), // only a search for its title or writer finds it
    editions: z.int().positive(), // of this book, with this one
  })
export type SearchResult = z.infer<typeof searchResultSchema>

const countsByName = z.record(z.string(), z.int().nonnegative())

/** The whole answer of search_books. A missing option has no books. */
export const searchAnswerSchema = z.object({
  total: z.int().nonnegative(),
  similar: z.int().nonnegative(),
  spare: z.int().nonnegative(), // editions of a shown book, which are not shown
  counts: z.partialRecord(
    z.enum([
      'genres',
      'languages',
      'lived',
      'printed',
      'places',
      'ease',
      'extras',
    ]),
    countsByName,
  ),
  books: z.array(searchResultSchema),
})
export type SearchAnswer = z.infer<typeof searchAnswerSchema>

/** The answer of suggest_books: a few books for words that are still being typed. */
export const suggestedBooksSchema = z.array(
  searchResultSchema.pick({
    id: true,
    title: true,
    authors: true,
    primary_genre: true,
  }),
)
export type SuggestedBook = z.infer<typeof suggestedBooksSchema>[number]

/** The answer of the read_book function: one book with its people and genres. */
export const bookPageSchema = bookSchema.extend({
  popularity: z.int().nonnegative(),
  is_famous: z.boolean(),
  genres: z.array(z.string()),
  people: z.array(
    personSchema
      .pick({ name: true, birth_year: true, death_year: true })
      .extend({ role: personRoleSchema }),
  ),
})
export type BookPage = z.infer<typeof bookPageSchema>

/** The answer of the open_book function: the same, with more about its people. */
export const openBookSchema = bookPageSchema.extend({
  persons: z.array(
    personSchema
      .pick({
        id: true,
        name: true,
        birth_year: true,
        death_year: true,
      })
      .extend({ role: personRoleSchema, years_are_guess: z.boolean() }),
  ),
  genre_names: z.record(z.string(), z.string()),
  is_adult: z.boolean(),
  other_editions: z.array(
    bookSchema
      .pick({ id: true, title: true, print_year: true, source: true })
      .extend({ helpers: z.array(z.string()) }),
  ),
})
export type OpenBook = z.infer<typeof openBookSchema>

/** What a card shows of a book, from list_books and the functions that use it. */
export const listedBooksSchema = z.array(
  searchResultSchema.pick({
    id: true,
    title: true,
    authors: true,
    language: true,
    primary_genre: true,
    editions: true,
  }),
)
export type ListedBooks = z.infer<typeof listedBooksSchema>

/** The one row in catalogue_stats, written by the pipeline after each load. */
export const catalogueStatsSchema = z.object({
  counts: z.object({ books: z.int().nonnegative() }),
  updated_at: z.string(),
})
export type CatalogueStats = z.infer<typeof catalogueStatsSchema>
