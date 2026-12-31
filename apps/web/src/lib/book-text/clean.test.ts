import { describe, expect, it } from 'vitest'
import { BookCleaner } from './clean'
import { plainText, type Block, type Part } from './format'

/** All texts here are invented. */
function clean(html: string, step = 7): { parts: Part[]; blocks: Block[] } {
  const parts: Part[] = []
  const cleaner = new BookCleaner((part) => parts.push(part))
  // In small pieces, as it comes from the network.
  for (let at = 0; at < html.length; at += step)
    cleaner.write(html.slice(at, at + step))
  const end = cleaner.end()
  const blocks = parts.flatMap((part) => part.blocks)
  expect(end).toEqual({ parts: parts.length, blocks: blocks.length })
  return { parts, blocks }
}
const long = (words: string) => `<p>${`${words} `.repeat(200)}</p>`

describe('cleaning a book', () => {
  it('leaves out the words of Project Gutenberg, and not the author’s', () => {
    const { blocks } =
      clean(`<html><head><title>x</title><style>p{}</style></head><body>
      <header class="pg-boilerplate pgheader" id="pg-header"><p>Licence</p></header>
      <p>Produced by A Volunteer</p>
      <p>Thanks to the Project Gutenberg team, see www.gutenberg.org</p>
      <p>New cover art included with this eBook is free.</p>
      <h1>A Title</h1><p>Mr. Gutenberg was a printer.</p>
      <p>The licence of a dog.</p>
      <footer class="pg-boilerplate" id="pg-footer"><p>Full licence</p></footer></body></html>`)
    expect(blocks.map(({ runs }) => plainText(runs))).toEqual([
      'A Title',
      'Mr. Gutenberg was a printer.',
      'The licence of a dog.',
    ])
  })

  it('knows the old marks around a text too', () => {
    const { blocks } = clean(`<p>Small print</p>
      <p>*** START OF THIS PROJECT GUTENBERG EBOOK X ***</p><p>One.</p>
      <p>*** END OF THIS PROJECT GUTENBERG EBOOK X ***</p><p>Licence</p>`)
    expect(blocks).toEqual([{ kind: 'text', runs: ['One.'] }])
  })

  it('lets nothing through that could run or load', () => {
    const { blocks } = clean(`<p onclick="evil()">Hi <script>evil()</script>
      <a href="javascript:evil()">there</a><img src="https://x.test/a.png" onerror="evil()">
      <iframe src="https://x.test"></iframe> &lt;script&gt;</p><svg><text>no</text></svg>`)
    expect(blocks).toEqual([{ kind: 'text', runs: ['Hi there <script>'] }])
  })

  it('keeps italics, bold, small capitals and links inside the book', () => {
    const { blocks } = clean(
      '<p>A <i>very</i> <b><em>big</em></b> <span class="smcap">Dog</span>.<a href="#n1"><sup>[1]</sup></a></p>' +
        '<p class="footnote" id="n1"><a href="#back">[1]</a> A note.</p>',
    )
    expect(blocks).toEqual([
      {
        kind: 'text',
        runs: [
          'A ',
          ['very', 'i'],
          ' ',
          ['big', 'bi'],
          ' ',
          ['Dog', 's'],
          '.',
          ['[1]', 'u', 'n1'],
        ],
      },
      { kind: 'note', runs: [['[1]', '', 'back'], ' A note.'], ids: ['n1'] },
    ])
  })

  it('keeps the lines of a poem and how far they stand to the right', () => {
    const lines = ({ runs }: Block) => plainText(runs).split('\n')
    const { blocks } = clean(`<pre>
     First line,
       second line,

     new stanza
</pre><div class="poem"><div class="stanza"><div class="verse">One</div>
      <div class="verse indent2">Two</div></div></div>
      <p class="poem">A<br>
      <span style="margin-left: 1em;">B</span></p>`)
    expect(blocks.map(({ kind }) => kind)).toEqual(Array(4).fill('verse'))
    expect(blocks.map(lines)).toEqual([
      ['First line,', '  second line,'],
      ['new stanza'],
      ['One', '\u00a0\u00a0Two'],
      ['A', '\u00a0\u00a0B'],
    ])
  })

  it('leaves pictures out, but keeps their captions and drawn first letters', () => {
    const { blocks } =
      clean(`<div class="figcenter"><img src="a.jpg" alt="A long story">
      <p class="caption">The house</p></div><p><img src="t.png" alt="T">he dog <span class="pagenum">[12]</span>ran.</p>`)
    expect(blocks).toEqual([
      { kind: 'caption', runs: ['The house'] },
      { kind: 'text', runs: ['The dog ran.'] },
    ])
  })

  it('makes rows of a table, and plain lines of a list with one column', () => {
    const { blocks } = clean(
      '<table><tr><td>A</td><td><p>1</p><p>2</p></td></tr><tr><td>Only</td></tr></table>',
    )
    expect(blocks).toEqual([
      { kind: 'row', cells: [['A'], ['1\n2']] },
      { kind: 'text', runs: ['Only'] },
    ])
  })

  it('begins a new part at a chapter, and counts the blocks on', () => {
    const text = long('one two three')
    const { parts } = clean(
      `<h1>Book</h1><h2>I</h2>${text}<h2>II</h2><p>short</p><h2>III</h2>${text}<h2>IV</h2><p>end</p>`,
      500,
    )
    // The short second chapter shares a page with the third.
    expect(parts.map(({ first, blocks }) => [first, blocks.length])).toEqual([
      [0, 3],
      [3, 4],
      [7, 2],
    ])
  })

  it('cuts a very long text without chapters into parts', () => {
    const { parts } = clean(long('many words here').repeat(60), 4_000)
    expect(parts.length).toBeGreaterThan(2)
    expect(JSON.stringify(parts[0]).length).toBeLessThan(70_000)
  })

  it.each([
    'पहला अध्याय, एक घर',
    'كان في البيت كلب',
    '這是一隻狗。',
    'Ο σκύλος',
  ])('keeps every script as it is: %s', (words) => {
    expect(clean(`<p>${words}</p>`).blocks).toEqual([
      { kind: 'text', runs: [words] },
    ])
  })

  it('finds the chapters of a Chinese book without headings', () => {
    const { blocks } = clean('<p>第二回　一個故事</p><p>第二天，他回家了。</p>')
    expect(blocks.map(({ kind }) => kind)).toEqual(['heading', 'text'])
  })
})
