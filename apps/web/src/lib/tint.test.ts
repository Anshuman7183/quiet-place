import { COVER_GENRES, STYLES } from '@quiet-place/shared'
import { describe, expect, it } from 'vitest'
import { tintOf } from './tint'

const SOFT = '#dbe8e6' // the palest text on a book page

describe('tintOf', () => {
  it.each(COVER_GENRES)('keeps text readable for %s', (genre) => {
    for (const colours of STYLES[genre]?.colours ?? []) {
      const [, colour = '', share = ''] =
        /(#\w{6}) (\d+)%/.exec(tintOf(colours)) ?? []
      const back = mixed(colour, '#04171a', Number(share) / 100)
      expect(contrast(back, luminance(rgb(SOFT))), colour).toBeGreaterThan(4.5)
    }
  })
})

type Three = [number, number, number]
const rgb = (colour: string) =>
  [1, 3, 5].map((start) => {
    const value = parseInt(colour.slice(start, start + 2), 16) / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  }) as Three

/** As "color-mix(in oklab)" does it. https://bottosson.github.io/posts/oklab */
function mixed(one: string, other: string, share: number): number {
  const [a, b] = [oklab(rgb(one)), oklab(rgb(other))]
  const [light, red, blue] = a.map(
    (value, index) => value * share + (b[index] ?? 0) * (1 - share),
  ) as Three
  const l = (light + 0.3963377774 * red + 0.2158037573 * blue) ** 3
  const m = (light - 0.1055613458 * red - 0.0638541728 * blue) ** 3
  const s = (light - 0.0894841775 * red - 1.291485548 * blue) ** 3
  return luminance([
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ])
}
function oklab([red, green, blue]: Three): Three {
  const l = Math.cbrt(
    0.4122214708 * red + 0.5363325363 * green + 0.0514459929 * blue,
  )
  const m = Math.cbrt(
    0.2119034982 * red + 0.6806995451 * green + 0.1073969566 * blue,
  )
  const s = Math.cbrt(
    0.0883024619 * red + 0.2817188376 * green + 0.6299787005 * blue,
  )
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ]
}
const luminance = ([red, green, blue]: Three) =>
  0.2126 * red + 0.7152 * green + 0.0722 * blue
const contrast = (one: number, other: number) =>
  (Math.max(one, other) + 0.05) / (Math.min(one, other) + 0.05)
