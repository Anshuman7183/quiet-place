import { PLACES } from './browse'

const names = new Intl.DisplayNames('en', {
  type: 'language',
  fallback: 'code',
})

// Codes that Intl has no name for. Most stand for a family of languages. The
// names are from the Library of Congress, and "rmq" from the list of SIL.
const FAMILIES: Record<string, string> = {
  alg: 'Algonquian languages',
  fiu: 'Finno-Ugrian languages',
  gem: 'Germanic languages',
  inc: 'Indic languages',
  ine: 'Indo-European languages',
  iro: 'Iroquoian languages',
  map: 'Austronesian languages',
  mkh: 'Mon-Khmer languages',
  myn: 'Mayan languages',
  nah: 'Nahuatl',
  nai: 'North American Indian languages',
  pra: 'Prakrit',
  rmq: 'Caló',
  roa: 'Romance languages',
  sem: 'Semitic languages',
  sit: 'Sino-Tibetan languages',
  sla: 'Slavic languages',
  smi: 'Sami languages',
  wen: 'Sorbian',
}

/** "fr" becomes "French". Codes nobody knows stay as they are. */
export function languageName(code: string): string {
  if (FAMILIES[code]) return FAMILIES[code]
  try {
    return names.of(code) ?? code
  } catch {
    return code
  }
}

/** For addresses: "nb" becomes "norwegian-bokmal". */
export const languageSlug = (code: string) =>
  languageName(code)
    .normalize('NFD')
    .toLowerCase()
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

/** How its own speakers call a language, if the computer knows it: "français". */
export function ownLanguageName(code: string): string | null {
  const tag = languageTag(code)
  if (!tag || FAMILIES[code]) return null
  const own = new Intl.DisplayNames(tag, { type: 'language', fallback: 'none' })
  // Without data for this language, Node answers in English.
  if (own.resolvedOptions().locale !== tag) return null
  const name = own.of(tag)
  return name && name !== languageName(code) ? name : null
}

/** The code that browsers and screen readers know: "chu" becomes "cu". */
export function languageTag(code: string): string | undefined {
  try {
    return Intl.getCanonicalLocales(code)[0]
  } catch {
    return undefined
  }
}

/** Where a book can be read, for its link. */
export function readingPlace(book: {
  id: number // Gutenberg's own number, for books from there
  scan_id: string | null
}): { name: string; address: string } {
  return book.scan_id
    ? {
        name: PLACES.archive,
        address: `https://archive.org/details/${encodeURIComponent(book.scan_id)}`,
      }
    : {
        name: PLACES.gutenberg,
        address: `https://www.gutenberg.org/ebooks/${book.id}`,
      }
}

/** "1862", or "347 BC" for -347. */
export const yearText = (year: number) =>
  year < 0 ? `${-year} BC` : String(year)

/** "1775 to 1817", "born 1775", "died 347 BC" or "about 1661 to 1731". Empty if unknown. */
export function lifeYears(
  birth: number | null,
  death: number | null,
  uncertain = false,
): string {
  const about = uncertain ? 'about ' : ''
  if (birth !== null && death !== null)
    return `${about}${yearText(birth)} to ${yearText(death)}`
  if (birth !== null) return `born ${about}${yearText(birth)}`
  if (death !== null) return `died ${about}${yearText(death)}`
  return ''
}

const numbers = new Intl.NumberFormat('en')

/** 78576 becomes "78,576". */
export const count = (value: number) => numbers.format(value)

const oneDigit = new Intl.NumberFormat('en', { maximumFractionDigits: 1 })

/** For narrow places: 35089 becomes "35k", and 9692 "9.7k". */
export function shortCount(value: number): string {
  if (value < 1000) return String(value)
  return value < 10_000
    ? `${oneDigit.format(value / 1000)}k`
    : `${Math.round(value / 1000)}k`
}

/** Who wrote a summary. The reader must always know when it was a computer. */
export const SUMMARY_SOURCES = {
  gutenberg: {
    short: 'Summary from Project Gutenberg.',
    long: 'Summary from Project Gutenberg.',
  },
  gutenberg_automatic: {
    short: 'Summary written by a computer.',
    long: 'This summary was written by a computer, not by a person. It comes from Project Gutenberg and can contain mistakes.',
  },
  open_library: {
    short: 'Description by the volunteers of Open Library.',
    long: 'Description by the volunteers of Open Library.',
  },
}
