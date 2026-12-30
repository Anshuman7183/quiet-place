import { mainTitle } from './titles'

/** What to type in a shop: the title without its subtitle, and the first writer. */
export const shopWords = (book: { title: string; authors: string[] }) =>
  [mainTitle(book.title), book.authors[0]?.replace(/ \([a-z]+\)$/, '')]
    .filter(Boolean)
    .join(' ')

/** Plain searches in three shops. We earn nothing from them. */
export function shopLinks(words: string): [name: string, address: string][] {
  const q = encodeURIComponent(words)
  return [
    ['Amazon India', `https://www.amazon.in/s?k=${q}&i=stripbooks`],
    ['Flipkart', `https://www.flipkart.com/search?q=${q}`],
    [
      'Google Play Books',
      `https://play.google.com/store/search?q=${q}&c=books`,
    ],
  ]
}
