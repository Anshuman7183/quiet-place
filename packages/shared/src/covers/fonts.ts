import { LETTER_WIDTHS } from './letter-widths'

/** The fonts that the drawings use, and fonts for titles in other scripts. */
export type LatinFont = keyof typeof LETTER_WIDTHS
export type ScriptFont = keyof typeof SCRIPTS
export type CoverFont = LatinFont | ScriptFont

/**
 * Scripts with their own font. The width is for one letter, in hundredths of the
 * text size, and a little generous, because letters join in many ways.
 */
const SCRIPTS = {
  chinese: {
    letters: /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u,
    width: 100,
    lineHeight: 1.2,
  },
  tamil: { letters: /\p{Script=Tamil}/u, width: 118, lineHeight: 1.3 },
  telugu: { letters: /\p{Script=Telugu}/u, width: 72, lineHeight: 1.45 },
  kannada: { letters: /\p{Script=Kannada}/u, width: 92, lineHeight: 1.4 },
  malayalam: { letters: /\p{Script=Malayalam}/u, width: 88, lineHeight: 1.35 },
  devanagari: {
    letters: /\p{Script=Devanagari}/u,
    width: 66,
    lineHeight: 1.35,
  },
  arabic: { letters: /\p{Script=Arabic}/u, width: 56, lineHeight: 1.5 },
  hebrew: { letters: /\p{Script=Hebrew}/u, width: 62, lineHeight: 1.2 },
  thai: { letters: /\p{Script=Thai}/u, width: 62, lineHeight: 1.45 },
}

// Every font of a drawing has the letters of Western and Central Europe, but
// not these few. Almendra, a font with old forms, has only the Western ones.
const EUROPEAN = /^[ -~\u00a0-\u017f‘’“”–—…]*$/
const WESTERN = /^[ -~\u00a0-\u00ff‘’“”–—…]*$/
const MISSING = /[ª­¹º½ĈĉĊċĔĕĜĝĠġĨĩĬĭĴĵŎŏŜŝŢţŨũŬŭŶŷ]/

/** The font of the drawing if it has every letter, else one that does. */
export function fontFor(title: string, wanted: LatinFont): CoverFont {
  for (const [name, script] of Object.entries(SCRIPTS)) {
    if (script.letters.test(title)) return name as ScriptFont
  }
  const known = wanted === 'almendra' ? WESTERN : EUROPEAN
  return known.test(title) && !MISSING.test(title) ? wanted : 'notoSerif'
}

const isScript = (font: CoverFont): font is ScriptFont =>
  Object.hasOwn(SCRIPTS, font)

export function lineHeightOf(font: CoverFont): number {
  if (isScript(font)) return SCRIPTS[font].lineHeight
  return font === 'notoSerif' ? 1.16 : 1.06 // room for dots below, as in "ṇ"
}

const tables = new Map<LatinFont, number[]>()
function tableOf(font: LatinFont): number[] {
  let table = tables.get(font)
  if (!table) {
    table = LETTER_WIDTHS[font].split(' ').map(Number)
    tables.set(font, table)
  }
  return table
}

const MARK = /\p{Mn}/u // accents and vowel signs that take no room
const WIDE = /[—…ÆŒæœ\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u

/** The width of a text, measured in its own text size. */
export function widthOf(text: string, font: CoverFont): number {
  const script = isScript(font) ? SCRIPTS[font] : null
  const table = tableOf(isScript(font) ? 'notoSerif' : font)
  let width = 0
  // NFD splits "é" into "e" and its accent.
  for (const letter of text.normalize('NFD')) {
    if (MARK.test(letter)) continue
    const known = table[letter.charCodeAt(0) - 32]
    if (known !== undefined) width += known
    else if (WIDE.test(letter)) width += 100
    else if (script?.letters.test(letter)) width += script.width
    else width += table[33] ?? 70 // "A", which is wider than most letters
  }
  return width / 100
}
