import { plainText, type Block, type Part } from './format'

/** A few blocks in a row, with the words they have in common with a question. */
export type Passage = { first: number; last: number; text: string }

const LONG_ENOUGH = 700 // letters. A passage ends after the block that reaches this
// The usual numbers of BM25: how fast more of the same word stops to count, and how
// much a long passage is held back.
const K = 1.2
const B = 0.75

// Words of a question that say nothing about what is asked.
const EMPTY = new Set(
  (
    'a an and any are as at be been book but by can chapter could did do does for from had ' +
    'has have he her him his how i if in is it its me my of on or our say says she should ' +
    'so story tell than that the their them there they this to us was we were what when ' +
    'where which who whom whose why will with would you your happen happens happened'
  ).split(' '),
)
const TOGETHER = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u

/** Very simple: "whales", "whaling" and "whaled" become "whal". */
function stem(word: string): string {
  if (word.length < 5 || !/^[a-z]+$/.test(word)) return word
  const short = word.replace(/(?:ies|ing|ed|es|s|y|e)$/, '')
  return short.length < 3 ? word : short
}

/** The words to compare. Chinese and Japanese have no spaces: there, pairs of signs. */
export function wordsOf(text: string): string[] {
  const plain = text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/(?<=\p{Script=Latin})\p{M}+/gu, '')
    .replace(/['’]s\b/g, '')
  return (plain.match(/[\p{L}\p{M}\p{N}]+/gu) ?? []).flatMap((word) => {
    if (!TOGETHER.test(word)) return EMPTY.has(word) ? [] : [stem(word)]
    const signs = [...word]
    return signs.length === 1
      ? signs
      : signs.slice(1).map((sign, index) => `${signs[index]}${sign}`)
  })
}

const textOf = ({ runs, cells }: Block) =>
  cells ? cells.map(plainText).join(' ') : plainText(runs)

/** Cuts a book into passages, up to and with the block `until`. */
export function cutPassages(parts: Part[], until = Infinity): Passage[] {
  const passages: Passage[] = []
  for (const { first, blocks } of parts) {
    let open: Passage | undefined
    for (const [index, block] of blocks.entries()) {
      const n = first + index
      if (n > until) return passages
      if (block.kind === 'break') continue
      const text = textOf(block)
      // A heading begins something new, but two headings in a row belong together.
      const isNew =
        block.kind === 'heading' && open && open.text.length > LONG_ENOUGH / 4
      if (!open || isNew) {
        open = { first: n, last: n, text }
        passages.push(open)
      } else {
        open.last = n
        open.text += `\n${text}`
      }
      if (open.text.length >= LONG_ENOUGH) open = undefined
    }
  }
  return passages
}

/**
 * The passages that fit a question best, the best one first. This is BM25: a word
 * counts more if few passages have it, and a passage more if it has it often.
 */
export function findPassages(
  question: string,
  passages: Passage[],
  howMany = 14,
): Passage[] {
  const wanted = [...new Set(wordsOf(question))]
  if (wanted.length === 0) return []
  const words = passages.map(({ text }) => wordsOf(text))
  const middle =
    words.reduce((sum, { length }) => sum + length, 0) / (words.length || 1)
  const scores = new Array<number>(passages.length).fill(0)
  let rarest = { firstAt: -1, passages: Infinity }
  for (const word of wanted) {
    const times = words.map((list) => list.filter((w) => w === word).length)
    const have = times.filter(Boolean).length
    if (have === 0) continue
    if (have < rarest.passages)
      rarest = { firstAt: times.findIndex(Boolean), passages: have }
    const weight = Math.log(1 + (words.length - have + 0.5) / (have + 0.5))
    times.forEach((count, index) => {
      if (count === 0) return
      const length = (words[index]?.length ?? 0) / middle
      scores[index]! +=
        (weight * count * (K + 1)) / (count + K * (1 - B + B * length))
    })
  }
  const best = scores
    .map((score, index) => ({ score, index }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, howMany)
    .map(({ index }) => index)
  // Books present a person or a thing where it comes first, so that passage is always
  // in: "Who is Queequeg?"
  if (rarest.firstAt >= 0 && !best.includes(rarest.firstAt))
    best.splice(Math.max(howMany - 1, 0), 1, rarest.firstAt)
  return best.map((index) => passages[index]!)
}
