/**
 * Until the database knows it itself: books for adults, and books that leave the
 * site. Every list of books goes through here. It goes away with the migration
 * 20261230000000_adult_books.sql.
 */
const LEAVING = new Set([30254, 31284])
const FOR_ADULTS = new Set([25305])

export const isLeaving = (id: number) => LEAVING.has(id)

/** For rows and shelves, where a book for adults never appears. */
export const forEveryone = <Book extends { id: number }>(books: Book[]) =>
  books.filter(({ id }) => !LEAVING.has(id) && !FOR_ADULTS.has(id))

export const withoutLeaving = <Book extends { id: number }>(books: Book[]) =>
  books.filter(({ id }) => !LEAVING.has(id))
