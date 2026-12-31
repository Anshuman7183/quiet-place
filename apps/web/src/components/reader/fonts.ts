import {
  Noto_Naskh_Arabic,
  Noto_Serif_Devanagari,
  Noto_Serif_Hebrew,
} from 'next/font/google'

// Literata has Latin, Greek and Cyrillic letters. The browser fetches one of these only
// when a page has letters from it. Chinese and Japanese fonts are many megabytes, so
// those books use the good ones that every phone and computer already has.
const devanagari = Noto_Serif_Devanagari({
  subsets: ['devanagari'],
  variable: '--font-devanagari',
  preload: false,
})
const arabic = Noto_Naskh_Arabic({
  subsets: ['arabic'],
  variable: '--font-arabic',
  preload: false,
})
const hebrew = Noto_Serif_Hebrew({
  subsets: ['hebrew'],
  variable: '--font-hebrew',
  preload: false,
})

export const READER_FONTS = `${devanagari.variable} ${arabic.variable} ${hebrew.variable}`
