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
