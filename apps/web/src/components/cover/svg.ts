import type { Shape, Step } from '@quiet-place/shared'

/**
 * The drawing as SVG text. A page has up to a hundred covers, and as text they
 * take about half the room of thousands of React elements. Every value comes
 * from our own drawings, except for letters, which are made safe.
 */
export function svgOf(
  shapes: Shape[],
  classes: { moving?: string; font?: string },
): string {
  return shapes
    .map((shape) => {
      if (shape.kind === 'moving') {
        const { from, to, seconds, around, delay } = shape.move
        const style = [
          from && `--from:${placed(from)}`,
          `--to:${placed(to)}`,
          `--time:${seconds}s`,
          from?.opacity !== undefined && `--faint:${from.opacity}`,
          to.opacity !== undefined && `--clear:${to.opacity}`,
          around && `transform-origin:${around[0]}px ${around[1]}px`,
          delay && `animation-delay:${delay}s`,
        ]
        return `<g${attributes({ class: classes.moving, style: style.filter(Boolean).join(';') })}>${svgOf(shape.shapes, classes)}</g>`
      }
      if (shape.kind === 'letter') {
        const { x, y, size, fill, text } = shape
        return `<text${attributes({ x, y, 'font-size': size, fill, 'text-anchor': 'middle', class: classes.font })}>${safe(text)}</text>`
      }
      return `<path${attributes({
        d: shape.d,
        fill: shape.fill,
        stroke: shape.stroke,
        'stroke-width': shape.width,
        'stroke-dasharray': shape.dashes,
        'stroke-linecap': shape.flat ? 'butt' : undefined,
        opacity: shape.opacity,
        style: shape.blend && `mix-blend-mode:${shape.blend}`,
      })}/>`
    })
    .join('')
}

// Single quotes, because double ones take more room inside JSON.
const attributes = (values: Record<string, string | number | undefined>) =>
  Object.entries(values)
    .filter(([, value]) => value !== undefined && value !== '')
    .map(([name, value]) => ` ${name}='${value}'`)
    .join('')

const safe = (text: string) =>
  text.replace(/[&<>]/g, (letter) => `&#${letter.charCodeAt(0)};`)

// Always the same list of steps, so the browser can go smoothly between two.
const placed = ({ x = 0, y = 0, turn = 0, grow = 1, widen = 1 }: Step = {}) =>
  `translate(${x}px,${y}px) rotate(${turn}deg) scale(${grow * widen},${grow})`
