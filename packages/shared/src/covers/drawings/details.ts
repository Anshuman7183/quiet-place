import { at } from '../shapes'

// Small parts that several drawings share.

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

/** A whole number from 0 up to, but not including, this one. */
export const below = (random: () => number, count: number) =>
  Math.floor(random() * count)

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
