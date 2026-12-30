import { describeCover, type CoverBook } from '@quiet-place/shared'
import { DrawnCover } from './drawn-cover'

/**
 * The drawn cover of a book. Screen readers skip it, so the title must also be
 * beside it, or in the name of its link.
 *
 * Use it only in server components: it brings all drawings with it.
 */
export function Cover(props: { book: CoverBook; isLive?: boolean }) {
  return <DrawnCover cover={describeCover(props.book)} isLive={props.isLive} />
}
