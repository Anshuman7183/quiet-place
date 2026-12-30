/**
 * The line of years for "Walk through time". It has the same room between two
 * of these years, so the centuries with many writers get more of it.
 */
const STOPS = [
  -600, -400, 0, 400, 1000, 1300, 1500, 1600, 1700, 1760, 1800, 1825, 1850,
  1875, 1900, 1925, 1950,
]
const PARTS = STOPS.length - 1
export const FIRST_YEAR = -600
export const LAST_YEAR = 1950
export const LINE = 1000 // the length of the whole line

/** Where a year is on the line. */
export function placeOf(year: number): number {
  const next = STOPS.findIndex((stop) => stop >= year)
  const part = next === -1 ? PARTS - 1 : Math.max(next - 1, 0)
  const [from = 0, to = 1] = STOPS.slice(part, part + 2)
  const place = ((part + (year - from) / (to - from)) / PARTS) * LINE
  return Math.min(Math.max(place, 0), LINE)
}

/** The year at a place on the line. There was no year 0. */
export function yearAt(place: number): number {
  const parts = (place / LINE) * PARTS
  const part = Math.min(Math.floor(parts), PARTS - 1)
  const [from = 0, to = 1] = STOPS.slice(part, part + 2)
  return Math.round(from + (to - from) * (parts - part)) || 1
}

export type Lifetime = { birth: number; death: number }

export const wasAlive = ({ birth, death }: Lifetime, year: number) =>
  birth <= year && year <= death

/** The age that somebody turned in a year. From 1 BC to AD 1 is one year. */
export const ageIn = ({ birth }: Lifetime, year: number) =>
  year - birth - (birth < 0 && year > 0 ? 1 : 0)

export const turned = (age: number, uncertain = false) =>
  age === 0
    ? `Born ${uncertain ? 'about ' : ''}this year`
    : `Turned ${uncertain ? 'about ' : ''}${age}`

/** Puts each life on the first row where it does not touch another one. */
export function rowsOf(lives: Lifetime[]): number[] {
  const ends: number[] = []
  return lives.map(({ birth, death }) => {
    const free = ends.findIndex((end) => end < placeOf(birth) - 4)
    const row = free === -1 ? ends.length : free
    ends[row] = placeOf(death)
    return row
  })
}

/** People of the same time. The more years together, the better. */
export function livedAtTheSameTime<Person extends Lifetime>(
  one: Lifetime,
  others: Person[],
  wanted: number,
): Person[] {
  const closeness = (other: Person) =>
    Math.min(one.death, other.death) -
    Math.max(one.birth, other.birth) -
    Math.abs(one.birth - other.birth) / 4
  return others
    .filter((other) => closeness(other) > 8)
    .sort((a, b) => closeness(b) - closeness(a))
    .slice(0, wanted)
}
