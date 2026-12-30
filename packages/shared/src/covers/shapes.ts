/**
 * A drawing as plain data. The website turns it into SVG, and the mobile app
 * will do the same later. A cover is 200 wide and 300 high.
 */
export type Shape = Path | Letter | Moving

export type Path = {
  kind: 'path'
  d: string // the outline, in the path language of SVG
  fill?: string
  stroke?: string
  width?: number
  dashes?: string
  flat?: boolean // lines end without round caps
  opacity?: number
  blend?: 'multiply' | 'screen'
}

/** One big letter, in the font of the title. */
export type Letter = {
  kind: 'letter'
  text: string
  x: number // the middle
  y: number // the line it stands on
  size: number
  fill: string
}

export type Moving = { kind: 'moving'; move: Move; shapes: Shape[] }

/** Goes there and back, again and again. */
export type Move = {
  seconds: number // one way
  to: Step
  from?: Step
  around?: readonly [x: number, y: number] // the point it turns around
  delay?: number
}

export type Step = {
  x?: number
  y?: number
  turn?: number // degrees
  grow?: number // 1 is the same size
  widen?: number // only sideways
  opacity?: number
}

// ------------------------------------------------------------ outlines

const short = (value: number) => Math.round(value * 10) / 10

/** The point at this distance. Angle 0 is up, 90 is to the right. */
export function at(x: number, y: number, angle: number, distance: number) {
  const turn = (angle * Math.PI) / 180
  return `${short(x + Math.sin(turn) * distance)} ${short(y - Math.cos(turn) * distance)}`
}

export function oval(
  x: number,
  y: number,
  rx: number,
  ry: number,
  turn = 0, // degrees
) {
  const angle = (turn * Math.PI) / 180
  const [dx, dy] = [Math.cos(angle) * rx, Math.sin(angle) * rx]
  const half = `a${short(rx)} ${short(ry)} ${short(turn)} 1 1`
  return `M${short(x - dx)} ${short(y - dy)}${half} ${short(2 * dx)} ${short(2 * dy)}${half} ${short(-2 * dx)} ${short(-2 * dy)}Z`
}

export const circle = (x: number, y: number, r: number) => oval(x, y, r, r)

export const box = (x: number, y: number, width: number, height: number) =>
  `M${short(x)} ${short(y)}h${short(width)}v${short(height)}h${short(-width)}Z`

/** Straight sides between these points, turned around one point if asked. */
export function polygon(
  points: ReadonlyArray<readonly [x: number, y: number]>,
  turn = 0,
  [cx, cy]: readonly [x: number, y: number] = [0, 0],
) {
  const angle = (turn * Math.PI) / 180
  const corners = points.map(([x, y]) => {
    const [dx, dy] = [x - cx, y - cy]
    const right = cx + dx * Math.cos(angle) - dy * Math.sin(angle)
    const down = cy + dx * Math.sin(angle) + dy * Math.cos(angle)
    return `${short(right)} ${short(down)}`
  })
  return `M${corners.join('L')}Z`
}

/** A round dot. Use it with `line`: the width of the line is its size. */
export const dot = (x: number, y: number) => `M${short(x)} ${short(y)}h0`

/** Pointed at both ends: a petal, a leaf, a flame or a feather. */
export function leaf(
  x: number,
  y: number,
  angle: number,
  length: number,
  width: number,
) {
  // The curve reaches half of the way to its control point.
  const bend = Math.atan2(width, length / 2) * (180 / Math.PI)
  const reach = Math.hypot(width, length / 2)
  return `M${short(x)} ${short(y)}Q${at(x, y, angle - bend, reach)} ${at(x, y, angle, length)}Q${at(x, y, angle + bend, reach)} ${short(x)} ${short(y)}Z`
}

/** Joins the outline that `draw` gives for 0, 1, 2 and so on. */
export const repeat = (times: number, draw: (index: number) => string) =>
  Array.from({ length: times }, (_, index) => draw(index)).join('')

// ------------------------------------------------------------ paint

/** Outlines of one colour become one path, so a page has fewer elements. */
export const fill = (colour: string, ...outlines: string[]): Path => ({
  kind: 'path',
  d: outlines.join(''),
  fill: colour,
})

export const line = (
  colour: string,
  width: number,
  ...outlines: string[]
): Path => ({
  kind: 'path',
  d: outlines.join(''),
  stroke: colour,
  width,
})

export const moving = (move: Move, ...shapes: Shape[]): Moving => ({
  kind: 'moving',
  move,
  shapes,
})
