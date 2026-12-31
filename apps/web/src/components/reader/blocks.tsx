import type { MouseEvent, ReactNode } from 'react'
import type { Block, Part, Run } from '@/lib/book-text/format'
import styles from './reader.module.css'

const TAGS = { i: 'i', b: 'b', u: 'sup', d: 'sub' } as const

type Follow = {
  go: (event: MouseEvent, target: string) => void
  leadsNowhere: (target: string) => boolean // such as to a picture we left out
}

function Words({ runs = [], follow }: { runs?: Run[]; follow: Follow }) {
  return runs.map((run, index) => {
    if (typeof run === 'string') return run
    const [text, marks, target] = run
    let words: ReactNode = text
    if (target && !follow.leadsNowhere(target))
      words = (
        <a href={`#${target}`} onClick={(event) => follow.go(event, target)}>
          {text}
        </a>
      )
    for (const mark of marks) {
      const Tag = TAGS[mark as keyof typeof TAGS]
      words = Tag ? (
        <Tag>{words}</Tag>
      ) : (
        <span className="[font-variant:small-caps]">{words}</span>
      )
    }
    return <span key={index}>{words}</span>
  })
}

/** One part of the book. React writes every word as text, never as HTML. */
export function Blocks({ part, follow }: { part: Part; follow: Follow }) {
  const shown: ReactNode[] = []
  for (let at = 0; at < part.blocks.length; at++) {
    const block = part.blocks[at] as Block
    const n = part.first + at
    if (block.kind !== 'row') {
      shown.push(<One key={n} n={n} block={block} follow={follow} />)
      continue
    }
    const rows: [number, Block][] = []
    for (let row = block; row?.kind === 'row'; row = part.blocks[++at] as Block)
      rows.push([part.first + at, row])
    at--
    shown.push(
      // A wide table scrolls, also with the keyboard.
      <div
        key={n}
        className={styles.table}
        tabIndex={0}
        role="group"
        aria-label="Table"
      >
        <table>
          <tbody>
            {rows.map(([number, { cells = [] }]) => (
              <tr key={number} data-n={number}>
                {cells.map((cell, index) => (
                  <td key={index} dir="auto">
                    <Words runs={cell} follow={follow} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>,
    )
  }
  return shown
}

function One(props: { n: number; block: Block; follow: Follow }) {
  const { block, n } = props
  if (block.kind === 'break') return <hr data-n={n} />
  const words = <Words runs={block.runs} follow={props.follow} />
  if (block.kind === 'heading') {
    // The page has its own h1, the title of the book.
    const Tag = `h${(block.level ?? 2) + 1}` as 'h2' | 'h3' | 'h4' | 'h5'
    return (
      <Tag data-n={n} dir="auto" tabIndex={-1} className="outline-none">
        {words}
      </Tag>
    )
  }
  const look = block.kind === 'text' ? '' : styles[block.kind]
  const align = block.align ? styles[block.align] : ''
  return (
    <p data-n={n} dir="auto" className={`${look} ${align}`}>
      {words}
    </p>
  )
}
