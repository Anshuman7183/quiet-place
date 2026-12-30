import { at } from '../shapes'

// Small parts that several drawings use.

type Random = () => number

/** A whole number from 0, always smaller than `count`. */
export const oneOf = (random: Random, count: number) =>
  Math.floor(random() * count)

/** Left or right. */
export const eitherSide = (random: Random): 1 | -1 => (random() < 0.5 ? 1 : -1)

/** The first to the last item, each with its own numbers. */
export const times = <Item>(count: number, make: (index: number) => Item) =>
  Array.from({ length: count }, (_, index) => make(index))

/** Green counts most for how light a colour looks, and is enough here. */
export const isLight = (colour: string) =>
  parseInt(colour.slice(3, 5), 16) > 128

const short = (value: number) => Math.round(value * 10) / 10

/** The moon when it is not full. */
export const crescent = (x: number, y: number, r: number) =>
  `M${short(x + r)} ${short(y + r * 0.1)}A${r} ${r} 0 1 1 ${short(x - r * 0.1)} ${short(y - r)}A${short(r * 0.78)} ${short(r * 0.78)} 0 0 0 ${short(x + r)} ${short(y + r * 0.1)}Z`

/** A bird far away. */
export const farBird = (x: number, y: number) =>
  `M${short(x)} ${short(y)}q5 -7 9 0q5 -7 9 0`

/** Water or hills from here to the bottom of the cover. */
export const wave = (x: number, y: number) =>
  `M${x} ${y}q15 -15 30 0${'t30 0'.repeat(10)}V310H${x}Z`

/** A thin moon, open to the upper right. */
export const moon = (x: number, y: number, r: number) => {
  const [start, end] = [at(x, y, 18, r), at(x, y, 108, r)]
  const inner = Math.round(r * 8) / 10
  return `M${start}A${r} ${r} 0 1 0 ${end}A${inner} ${inner} 0 1 1 ${start}Z`
}

export const star = (x: number, y: number, r: number, points = 5) =>
  `M${Array.from({ length: points * 2 }, (_, index) =>
    at(x, y, (index * 180) / points, index % 2 ? r * 0.42 : r),
  ).join('L')}Z`

/** A bird far away. Draw it with `line`. */
export const bird = (x: number, y: number, size: number) =>
  `M${x - size} ${y}q${size / 2} ${-size * 0.6} ${size} 0q${size / 2} ${-size * 0.6} ${size} 0`

const lightness = (colour: string) =>
  [1, 3, 5].reduce(
    (sum, start) => sum + parseInt(colour.slice(start, start + 2), 16),
    0,
  )

/** The same two colours, the darker one first. */
export const darkFirst = (one: string, other: string): [string, string] =>
  lightness(one) < lightness(other) ? [one, other] : [other, one]

/** The one of these two colours that is easier to see on the first colour. */
export const farFrom = (ground: string, one: string, other: string) =>
  Math.abs(lightness(one) - lightness(ground)) >
  Math.abs(lightness(other) - lightness(ground))
    ? one
    : other
