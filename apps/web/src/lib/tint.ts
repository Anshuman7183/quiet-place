import type { Colours } from '@quiet-place/shared'

// Mixed into the colour of the cover, so that white text is always readable.
const DEEP = '#04171a'

/** The background of a book page: the strongest colour of the cover, in the dark. */
export function tintOf([back, , main, second]: Colours): string {
  const isStrong = (colour: string) => {
    const light = lightness(colour)
    return light >= 0.13 && light <= 0.8
  }
  const colour = isStrong(back) ? back : lightness(main) > 0.6 ? second : main
  const mixed = (share: number) =>
    `color-mix(in oklab, ${colour} ${share}%, ${DEEP})`
  return `radial-gradient(120% 110% at 26% 40%, ${mixed(42)}, ${mixed(20)} 78%)`
}

function lightness(colour: string): number {
  const [red = 0, green = 0, blue = 0] = [1, 3, 5].map(
    (start) => parseInt(colour.slice(start, start + 2), 16) / 255,
  )
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}
