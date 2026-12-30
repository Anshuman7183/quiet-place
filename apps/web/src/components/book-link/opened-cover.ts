/**
 * The cover that somebody just opened, as it is on the page. The book page shows
 * it at once, while the rest of the book is still on its way.
 */
let opened: string | null = null

export const rememberCover = (place: Element) => {
  opened = place.querySelector('[data-cover]')?.innerHTML ?? null
}
export const openedCover = () => opened
export const forgetCover = () => {
  opened = null
}
