import { Parser } from 'htmlparser2'
import { plainText, type Block, type End, type Part, type Run } from './format'

const SHORTEST_PART = 1_500 // letters. Shorter chapters share a page
const LONGEST_PART = 60_000 // for books without any headings

const BLOCKS = new Set(
  (
    'address article aside blockquote body caption center dd div dl dt fieldset figcaption figure ' +
    'footer form h1 h2 h3 h4 h5 h6 header li main nav ol p pre section table tbody tfoot thead tr ul'
  ).split(' '),
)
const NOT_TEXT = new Set(
  'head script style title noscript template svg math audio video object iframe select button textarea'.split(
    ' ',
  ),
)
const MARKS: Record<string, string> = {
  i: 'i',
  em: 'i',
  cite: 'i',
  dfn: 'i',
  var: 'i',
  b: 'b',
  strong: 'b',
  sup: 'u',
  sub: 'd',
}

// Classes that the volunteers of Project Gutenberg use for the same things.
const BOILERPLATE = /\bpg-boilerplate\b/
const NUMBER_IN_MARGIN =
  /\b(page-?(num(ber)?|no)s?|pgnum|line-?(num(ber)?|no)s?)\b/i
const VERSE = /\b(poem|poetry|verse\w*|stanza|canto|linegroup|lg)\b/i
const STANZA = /\b(stanza|linegroup|lg)\b/i
const NOTE = /\bfootnotes?\b/i
const CAPTION = /\b(caption\w*|fig(ure|center|left|right)?|illus\w*)\b/i

// The words around a book that are not the author's.
const START = /^\W*START OF (THE|THIS) PROJECT GUTENBERG/i
const END = /^\W*END OF (THE|THIS) PROJECT GUTENBERG/i
const ABOUT_THE_FILE =
  /project gutenberg|gutenberg\.(org|net)|pgdp\.net|\bthis e-?(book|text)\b|\be-?(book|text) \[? ?#/i
// "Chapter 12" in Chinese and Japanese books, which often have no real headings.
const CHINESE_CHAPTER = /^第[^\s，。]{1,8}[回章卷節节]/
const AT_THE_TOP =
  /^\W*((produced|transcribed|e-?text prepared|scanned|digitized) by\b|(title|author|language|release date|character set encoding|credits): )/i

type Open = {
  name: string
  isBlock: boolean
  skips: boolean
  kind: Block['kind']
  level?: number
  align?: Block['align']
  marks: string
  target?: string
  isStanza: boolean // each block inside is one line of it
  isPre: boolean
}
const OUTSIDE: Open = {
  name: '',
  isBlock: false,
  skips: false,
  kind: 'text',
  marks: '',
  isStanza: false,
  isPre: false,
}

/**
 * Turns the HTML of a Gutenberg book into our clean format while it is still arriving.
 * It reads only text and a short list of marks, and forgets everything else.
 */
export class BookCleaner {
  private open: Open[] = [OUTSIDE]
  private runs: Run[] = []
  private cells: Run[][] | null = null
  private ids: string[] = []
  private linked = new Set<string>()
  private part: Block[] = []
  private letters = 0
  private hasText = false // more than headings in this part
  private blocks = 0
  private parts = 0
  private isOver = false
  private parser = new Parser(
    {
      onopentag: (name, attributes) => this.start(name, attributes),
      ontext: (text) => this.text(text),
      onclosetag: () => this.close(),
    },
    { decodeEntities: true, lowerCaseTags: true },
  )

  constructor(private send: (part: Part) => void) {}

  write(html: string): void {
    if (!this.isOver) this.parser.write(html)
  }

  end(): End {
    this.parser.end()
    this.finishBlock()
    this.finishPart()
    return { parts: this.parts, blocks: this.blocks }
  }

  private get now(): Open {
    return this.open.at(-1) ?? OUTSIDE
  }

  private start(name: string, attributes: Record<string, string>): void {
    const above = this.now
    const { class: names = '', style = '', id, href } = attributes
    const isBlock = BLOCKS.has(name)
    const skips =
      above.skips ||
      NOT_TEXT.has(name) ||
      BOILERPLATE.test(names) ||
      NUMBER_IN_MARGIN.test(names)
    const isPre = above.isPre || name === 'pre'
    const next: Open = { ...above, name, isBlock, skips, isPre }
    this.open.push(next)
    if (skips) return

    // A block inside a stanza is one of its lines.
    if (isBlock && !above.isStanza) this.finishBlock()
    if (isBlock) {
      next.isStanza = above.isStanza || STANZA.test(names)
      if (isPre || VERSE.test(names)) next.kind = 'verse'
      if (name === 'blockquote' && next.kind === 'text') next.kind = 'quote'
      if (name === 'li') next.kind = 'item'
      if (NOTE.test(names)) next.kind = 'note'
      if (CAPTION.test(names) || name === 'figcaption') next.kind = 'caption'
      if (name === 'tr') this.cells = []
      const align = /text-align:\s*(center|right)/.exec(style)?.[1] ?? names
      if (/\b(center|centered|centre)\b/.test(align)) next.align = 'center'
      else if (/\bright\b/.test(align)) next.align = 'end'
      const heading = /^h([1-6])$/.exec(name)?.[1]
      if (heading) {
        next.kind = 'heading'
        next.level = Math.min(Number(heading), 4)
      } else if (name === 'p' && /margin-top:\s*4em/.test(style)) {
        // How Gutenberg's own program marks a chapter that has no heading.
        next.level = 2
      }
    }
    const mark =
      MARKS[name] ??
      (/\b(smcap|smallcaps?|sc)\b/i.test(names)
        ? 's'
        : /\b(italics?|ital)\b/i.test(names)
          ? 'i'
          : '')
    if (mark && !next.marks.includes(mark)) next.marks += mark

    const anchor = id ?? (name === 'a' ? attributes.name : undefined)
    if (anchor && (name === 'a' || this.linked.has(anchor)))
      this.ids.push(anchor)
    if (name === 'a' && href?.startsWith('#') && href.length > 1) {
      next.target = href.slice(1)
      this.linked.add(next.target)
    }
    if (name === 'br') this.add('\n')
    if (name === 'hr') this.keep({ kind: 'break' })
    // A drawn first letter of a chapter. Other pictures are left out.
    if (name === 'img' && /^["'“‘«]?\p{L}$/u.test(attributes.alt?.trim() ?? ''))
      this.add(attributes.alt?.trim() ?? '')
    this.indent(names, style)
  }

  /** Lines of a poem that begin further to the right. */
  private indent(names: string, style: string): void {
    if (this.now.kind !== 'verse' && this.now.name !== 'span') return
    const line = plainText(this.runs)
    if (line && !line.endsWith('\n')) return
    const wide = /(?:margin-left|text-indent|padding-left):\s*([\d.]+)em/.exec(
      style,
    )?.[1]
    const step = /\b(?:indent|ind|in|i)-?(\d{1,2})\b/.exec(names)?.[1]
    const spaces = wide
      ? Math.round(Number(wide) * 2)
      : Number(step ?? (/\bverseind\b/.test(names) ? 2 : 0))
    if (spaces > 0 && (line || this.now.kind === 'verse'))
      this.add('\u00a0'.repeat(Math.min(spaces, 16)))
  }

  private close(): void {
    const closed = this.open.length > 1 ? this.open.pop() : undefined
    if (!closed || closed.skips) return
    if (closed.name === 'td' || closed.name === 'th') {
      const cell = tidy(this.runs, false)
      this.runs = []
      if (this.cells && cell.length > 0) this.cells.push(cell)
    } else if (closed.isBlock) {
      if (this.now.isStanza) this.add('\n')
      else this.finishBlock(closed)
    }
  }

  private text(text: string): void {
    if (this.now.skips) return
    const words = this.now.isPre
      ? text.replace(/\r\n?/g, '\n')
      : text.replace(/[ \t\r\n\f]+/g, ' ')
    this.add(words)
  }

  private add(text: string): void {
    const { marks, target, isPre } = this.now
    const last = this.runs.at(-1)
    if (!isPre && text.startsWith(' ')) {
      const before = typeof last === 'string' ? last : last?.[0]
      if (!before || /[ \n]$/.test(before)) text = text.slice(1)
    }
    if (!text) return
    if (!marks && !target) {
      if (typeof last === 'string')
        this.runs[this.runs.length - 1] = last + text
      else this.runs.push(text)
    } else if (Array.isArray(last) && last[1] === marks && last[2] === target) {
      last[0] += text
    } else this.runs.push(target ? [text, marks, target] : [text, marks])
  }

  private finishBlock(from: Open = this.now): void {
    if (from.name === 'tr' && this.cells) {
      const cells = this.cells
      this.cells = null
      this.runs = []
      const [only] = cells
      if (cells.length > 1) this.keep({ kind: 'row', cells })
      else if (only) this.keep({ kind: 'text', runs: only })
      return
    }
    // What stands in a cell stays there, also in several paragraphs.
    if (this.cells) {
      if (/[^\n]$/.test(plainText(this.runs))) this.add('\n')
      return
    }
    const runs = this.runs
    this.runs = []
    const isVerse = from.kind === 'verse'
    // In a <pre>, an empty line ends a stanza.
    for (const piece of isVerse ? stanzas(runs) : [runs]) {
      const words = tidy(piece, isVerse)
      if (words.length === 0) continue
      const text = plainText(words)
      const isTitle =
        from.kind === 'heading' ||
        (text.length <= 80 &&
          (from.level !== undefined || CHINESE_CHAPTER.test(text)))
      this.keep({
        kind: isTitle ? 'heading' : from.kind,
        runs: words,
        ...(isTitle && { level: from.level ?? 2 }),
        ...(from.align && { align: from.align }),
      })
    }
  }

  private keep(block: Block): void {
    if (this.isOver) return
    const text = block.cells
      ? block.cells.map(plainText).join(' ')
      : plainText(block.runs)
    if (START.test(text)) {
      this.part = []
      this.letters = 0
      this.hasText = false
      return
    }
    if (END.test(text)) {
      this.isOver = true
      return
    }
    const isAtTheTop = this.parts === 0 && this.part.length < 15
    if (
      text.length < 2_000 &&
      (ABOUT_THE_FILE.test(text) || (isAtTheTop && AT_THE_TOP.test(text)))
    )
      return
    const isLine = block.kind === 'break'
    if (isLine && this.part.at(-1)?.kind === 'break') return

    if (
      (block.kind === 'heading' &&
        this.hasText &&
        this.letters >= SHORTEST_PART) ||
      this.letters >= LONGEST_PART
    )
      this.finishPart()
    if (this.ids.length > 0) {
      block.ids = this.ids
      this.ids = []
    }
    this.part.push(block)
    this.letters += text.length
    if (block.kind !== 'heading' && !isLine) this.hasText = true
  }

  private finishPart(): void {
    if (this.part.length === 0) return
    this.send({ first: this.blocks, blocks: this.part })
    this.blocks += this.part.length
    this.parts += 1
    this.part = []
    this.letters = 0
    this.hasText = false
  }
}

const withText = (run: Run, text: string): Run =>
  typeof run === 'string'
    ? text
    : ([text, run[1], ...(run[2] ? [run[2]] : [])] as Run)
const textOf = (run: Run) => (typeof run === 'string' ? run : run[0])

/** Cuts a poem at its empty lines. */
function stanzas(runs: Run[]): Run[][] {
  const found: Run[][] = [[]]
  for (const run of runs) {
    const pieces = textOf(run).split(/\n[ \t\u00a0]*\n(?:[ \t\u00a0]*\n)*/)
    pieces.forEach((piece, index) => {
      if (index > 0) found.push([])
      if (piece) found.at(-1)?.push(withText(run, piece))
    })
  }
  return found
}

/** No empty room around a text, and in a poem the same room taken from each line. */
function tidy(runs: Run[], isVerse: boolean): Run[] {
  let words = runs
  if (isVerse) {
    const lines = plainText(words)
      .split('\n')
      .filter((line) => line.trim())
    const room = Math.min(...lines.map((line) => line.search(/\S/)))
    if (room > 0 && Number.isFinite(room)) {
      let atStart = true
      words = words.map((run) => {
        const text = textOf(run)
        const cut = text
          .split('\n')
          .map((line, index) =>
            index > 0 || atStart
              ? line.replace(new RegExp(`^\\s{0,${room}}`), '')
              : line,
          )
          .join('\n')
        atStart = text.endsWith('\n')
        return withText(run, cut)
      })
    }
  }
  const result = [...words]
  while (result.length > 0) {
    const [first] = result
    if (first === undefined) break
    const text = textOf(first).replace(isVerse ? /^(\s*\n)+/ : /^\s+/, '')
    if (text) {
      result[0] = withText(first, text)
      break
    }
    result.shift()
  }
  while (result.length > 0) {
    const last = result.at(-1)
    if (last === undefined) break
    const text = textOf(last).trimEnd()
    if (text) {
      result[result.length - 1] = withText(last, text)
      break
    }
    result.pop()
  }
  return result.some((run) => textOf(run).trim()) ? result : []
}
