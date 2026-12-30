import { COVER_TEXT, type Cover } from '@quiet-place/shared'
import type { CSSProperties } from 'react'
import styles from './cover.module.css'
import { FONT_CLASSES } from './fonts'
import { svgOf } from './svg'

type Props = {
  cover: Cover
  isLive?: boolean // moves all the time, not only when it is pointed at
  hasText?: boolean // a very small cover is only a picture
}

/** A cover that is already described. Knows none of the drawings, so it is small. */
export function DrawnCover({ cover, isLive = false, hasText = true }: Props) {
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
        dangerouslySetInnerHTML={{
          __html: svgOf(cover.shapes, { moving: styles.moving, font }),
        }}
      />
      {hasText && (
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
            style={{
              fontSize: `${title.size}cqw`,
              lineHeight: title.lineHeight,
            }}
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
      )}
    </span>
  )
}

const Lines = ({ lines }: { lines: string[] }) =>
  lines.map((line, index) => (
    <span key={index} className={styles.line}>
      {line}
    </span>
  ))
