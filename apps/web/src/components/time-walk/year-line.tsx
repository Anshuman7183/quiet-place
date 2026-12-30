import { count, yearText } from '@/lib/names'
import { LINE, placeOf, rowsOf, wasAlive, yearAt } from '@/lib/time'
import type { Writer } from '@/lib/writers'
import styles from './time-walk.module.css'

const MARKS = [-400, 400, 1300, 1600, 1800, 1850, 1900]
const TOP = 8 // of the first line
const ROOM = 112 // for all lines, one below the other

/** The large year, and the slider that lies over the lives of the writers. */
export function YearLine(props: {
  writers: Writer[]
  place: number
  onChange: (place: number) => void
  alive: number | null // how many writers, for screen readers
}) {
  const { writers, place, onChange, alive } = props
  const year = yearAt(place)
  const rows = rowsOf(writers)
  const step = ROOM / (Math.max(...rows, 0) + 1)
  return (
    <>
      <output
        htmlFor="year"
        className="my-1 mb-4 -ml-[0.04em] block font-read text-[clamp(84px,17vw,230px)] leading-[0.95] font-light tracking-[-0.06em] tabular-nums"
      >
        {yearText(year)}
      </output>
      <div className={styles.lives}>
        <svg viewBox={`0 0 ${LINE} 150`} preserveAspectRatio="none" aria-hidden>
          {writers.map((writer, index) => (
            <line
              key={writer.id}
              x1={placeOf(writer.birth).toFixed(1)}
              x2={placeOf(writer.death).toFixed(1)}
              y1={(TOP + (rows[index] ?? 0) * step).toFixed(1)}
              y2={(TOP + (rows[index] ?? 0) * step).toFixed(1)}
              vectorEffect="non-scaling-stroke"
              className={`${styles.life} ${wasAlive(writer, year) ? styles.alive : ''}`}
            />
          ))}
        </svg>
        <input
          type="range"
          id="year"
          min={0}
          max={LINE}
          value={place}
          onChange={(event) => onChange(Number(event.target.value))}
          className={styles.slider}
          aria-label="Year"
          aria-valuetext={
            alive === null
              ? yearText(year)
              : `${yearText(year)}, ${count(alive)} writers alive`
          }
        />
      </div>
      <div
        aria-hidden
        className="relative h-7.5 border-t border-white/25 text-small text-soft"
      >
        {MARKS.map((mark, index) => (
          <span
            key={mark}
            style={{ left: `${(placeOf(mark) / LINE) * 100}%` }}
            className={`absolute top-1.5 -translate-x-1/2 whitespace-nowrap ${index % 2 ? 'max-[800px]:hidden' : ''}`}
          >
            {mark === 400 ? 'AD 400' : yearText(mark)}
          </span>
        ))}
      </div>
    </>
  )
}
