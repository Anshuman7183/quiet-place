import {
  COVER_TEXT,
  describeCover,
  type CoverBook,
  type Shape,
  type Step,
} from '@quiet-place/shared'
import type { CSSProperties } from 'react'
import styles from './cover.module.css'
import { FONT_CLASSES } from './fonts'

type Props = {
  book: CoverBook
  isLive?: boolean // moves all the time, not only when it is pointed at
}

/**
 * The drawn cover of a book. Screen readers skip it, so the title must also be
 * beside it, or in the name of its link.
 */
export function Cover({ book, isLive = false }: Props) {
  const cover = describeCover(book)
  const { title, author } = cover
  const font = FONT_CLASSES[cover.font]
  return (
    <span
      aria-hidden
      className={`${styles.cover} ${isLive ? styles.live : ''}`}
      style={
        {
          '--cover-back': cover.colours[0],
          '--cover-ink': cover.colours[1],
        } as CSSProperties
      }
    >
      <svg
        viewBox="0 0 200 300"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={styles.drawing}
      >
        <Shapes shapes={cover.shapes} font={font} />
      </svg>
      <span
        dir="auto"
        className={`${styles.text} ${cover.isCentred ? styles.centred : ''}`}
        style={{
          top: `${COVER_TEXT.top}cqw`,
          left: `${COVER_TEXT.left}cqw`,
          width: `${COVER_TEXT.width}cqw`,
        }}
      >
        <span
          className={`${styles.title} ${font}`}
          style={{ fontSize: `${title.size}cqw`, lineHeight: title.lineHeight }}
        >
          <Lines lines={title.lines} />
        </span>
        {author && (
          <span
            className={styles.author}
            style={{
              marginTop: `${COVER_TEXT.authorGap}cqw`,
              fontSize: `${author.size}cqw`,
              lineHeight: author.lineHeight,
            }}
          >
            <Lines lines={author.lines} />
          </span>
        )}
      </span>
    </span>
  )
}

const Lines = ({ lines }: { lines: string[] }) =>
  lines.map((line, index) => (
    <span key={index} className={styles.line}>
      {line}
    </span>
  ))

function Shapes({ shapes, font }: { shapes: Shape[]; font?: string }) {
  return shapes.map((shape, index) => {
    if (shape.kind === 'moving') {
      const { from, to, seconds, around = [0, 0], delay } = shape.move
      const style = {
        '--from': placed(from),
        '--to': placed(to),
        '--time': `${seconds}s`,
        '--faint': from?.opacity,
        '--clear': to.opacity,
        transformOrigin: `${around[0]}px ${around[1]}px`,
        animationDelay: delay && `${delay}s`,
      } as CSSProperties
      return (
        <g key={index} className={styles.moving} style={style}>
          <Shapes shapes={shape.shapes} font={font} />
        </g>
      )
    }
    if (shape.kind === 'letter') {
      return (
        <text
          key={index}
          x={shape.x}
          y={shape.y}
          fontSize={shape.size}
          fill={shape.fill}
          textAnchor="middle"
          className={font}
        >
          {shape.text}
        </text>
      )
    }
    return (
      <path
        key={index}
        d={shape.d}
        fill={shape.fill}
        stroke={shape.stroke}
        strokeWidth={shape.width}
        strokeDasharray={shape.dashes}
        strokeLinecap={shape.flat ? 'butt' : undefined}
        opacity={shape.opacity}
        style={shape.blend ? { mixBlendMode: shape.blend } : undefined}
      />
    )
  })
}

// Always the same list of steps, so the browser can go smoothly between two.
const placed = ({ x = 0, y = 0, turn = 0, grow = 1, widen = 1 }: Step = {}) =>
  `translate(${x}px,${y}px) rotate(${turn}deg) scale(${grow * widen},${grow})`
