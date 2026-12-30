import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = readFileSync(new URL('./globals.css', import.meta.url), 'utf8')

/** The colours in one block of the stylesheet, such as ":root". */
function colours(selector: string): Record<string, string> {
  const start = css.indexOf(`\n${selector} {`)
  const block = css.slice(start, css.indexOf('\n}', start))
  return Object.fromEntries(
    [...block.matchAll(/--([a-z-]+): (#[0-9a-f]{6}|var\(--[a-z]+\));/g)].map(
      ([, name = '', value = '']) => [name, value],
    ),
  )
}

/** The contrast of two colours, as WCAG 2.2 defines it. */
function contrast(one = '', other = ''): number {
  const light = (colour: string) => {
    const [red = 0, green = 0, blue = 0] = [1, 3, 5].map((start) => {
      const value = parseInt(colour.slice(start, start + 2), 16) / 255
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue
  }
  const [dark = 0, bright = 0] = [light(one), light(other)].sort(
    (a, b) => a - b,
  )
  return (bright + 0.05) / (dark + 0.05)
}

const evening = colours(':root')
const lights = {
  day: { ...evening, ...colours(":root[data-light='day']") },
  evening,
  night: { ...evening, ...colours(":root[data-light='night']") },
}

describe.each(Object.entries(lights))('the colours of %s', (_, light) => {
  it('have readable text', () => {
    for (const text of ['ink', 'soft']) {
      expect(contrast(light[text], light.page)).toBeGreaterThanOrEqual(4.5)
      expect(contrast(light[text], light.mist)).toBeGreaterThanOrEqual(4.5)
      const inRoom = light[`room-${text}`]
      expect(contrast(inRoom, light.room)).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('have visible borders and focus', () => {
    for (const mark of ['edge', 'accent']) {
      expect(contrast(light[mark], light.page)).toBeGreaterThanOrEqual(3)
      expect(contrast(light[mark], light.mist)).toBeGreaterThanOrEqual(3)
    }
    expect(contrast(light['room-accent'], light.room)).toBeGreaterThan(3)
  })
})

it('has readable text on the parts that are always dark', () => {
  const dark = colours('.on-night')
  expect(contrast(dark.ink, evening.night)).toBeGreaterThanOrEqual(4.5)
  expect(contrast(dark.soft, evening.night)).toBeGreaterThanOrEqual(4.5)
  expect(contrast(evening.lamp, evening.night)).toBeGreaterThanOrEqual(3)
})

// Both would make a class called "text-…", and the colour would win.
it('has no size with the name of a colour', () => {
  const names = (kind: string) =>
    [...css.matchAll(new RegExp(`--${kind}-([a-z]+):`, 'g'))].map(
      ([, name]) => name,
    )
  const sizes = names('text')
  expect(sizes.length).toBeGreaterThan(0)
  expect(sizes.filter((name) => names('color').includes(name))).toEqual([])
})
