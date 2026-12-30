import { z } from 'zod'

/** The answer of the database function writers_alive. */
export const writersAnswerSchema = z.object({
  total: z.int(),
  writers: z.array(
    z.object({
      id: z.int(),
      name: z.string(),
      birth: z.int(),
      death: z.int(),
      about: z.boolean(), // the years are not certain
      books: z.int(),
      book: z.object({
        id: z.int(),
        title: z.string(),
        genre: z.string().nullable(),
      }),
    }),
  ),
})
export type AliveRow = z.infer<typeof writersAnswerSchema>['writers'][number]
