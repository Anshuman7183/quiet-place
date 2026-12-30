import {
  at,
  box,
  circle,
  dot,
  fill,
  leaf,
  line,
  moving,
  oval,
  polygon,
  repeat,
  type Shape,
} from '../shapes'
import type { Colours, Drawing, Style } from './style'

// ------------------------------------------------------------- history

/** A temple on layers of old ground. */
const temple: Drawing = {
  top: 144,
  draw: ([, ink, main, second], random) => [
    moving(
      { seconds: 7, to: { x: -96, y: -2 } },
      fill(main, circle(150, 172, 22)),
    ),
    ...[0, 1, 2, 3, 4].map((index) =>
      fill(
        index % 2 ? main : second,
        `M0 ${206 + index * 20}${repeat(9, (step) => `L${step * 25} ${(200 + index * 20 + random() * 13).toFixed(1)}`)}V310H0Z`,
      ),
    ),
    fill(
      ink,
      repeat(4, (index) => box(58 + index * 22, 176, 9, 48)),
      'M50 178L95.5 152L142 178Z',
      box(50, 222, 92, 7),
    ),
  ],
}

/** A castle with flags in the wind. */
const castle: Drawing = {
  top: 136,
  draw: ([back, ink, main, second], random) => {
    const tower = (x: number, y: number, width: number) =>
      box(x, y, width, 280 - y) +
      repeat(3, (index) => box(x - 3 + (index * (width - 2)) / 2, y - 9, 8, 11))
    const flag = (x: number, y: number) => [
      line(ink, 2.4, `M${x} ${y}V${y + 30}`),
      moving(
        {
          seconds: 0.8,
          from: { widen: 1 },
          to: { widen: 0.72, y: 2 },
          around: [x, y],
        },
        fill(main, `M${x} ${y}q9 -5 14 0t14 0l-5 7l5 7q-9 5 -14 0t-14 0Z`),
      ),
    ]
    return [
      ...flag(58, 148),
      ...flag(142, 158 - random() * 8),
      ...flag(100, 140),
      fill(
        ink,
        tower(42, 186, 32),
        tower(126, 194, 32),
        tower(86, 176, 28),
        box(66, 216, 70, 64),
      ),
      fill(
        back,
        'M88 282V252a12 12 0 0 1 24 0V282Z',
        box(54, 204, 7, 13),
        box(139, 212, 7, 13),
        box(97, 194, 7, 13),
      ),
      fill(second, 'M0 300V276Q100 256 200 276V300Z'),
    ]
  },
}

/** Sand runs through an hourglass. */
const hourglass: Drawing = {
  top: 134,
  draw: ([, ink, main, second]) => [
    moving(
      { seconds: 3, from: { turn: -4 }, to: { turn: 8 }, around: [100, 216] },
      fill(
        second,
        'M62 152Q62 196 95 216Q62 236 62 280H138Q138 236 105 216Q138 196 138 152Z',
      ),
      fill(
        main,
        'M70 180H130Q123 199 101 213H99Q77 199 70 180Z',
        'M66 278Q72 256 100 248Q128 256 134 278Z',
      ),
      { ...line(main, 2.6, 'M100 212V250'), dashes: '5 3', flat: true },
      fill(ink, box(50, 143, 100, 11), box(50, 278, 100, 11)),
      line(ink, 3.4, 'M56 152V280M144 152V280'),
    ),
  ],
}

// ----------------------------------------------------------- biography

/** Two sides of one person. */
const profile: Drawing = {
  top: 132,
  draw: ([, ink, main, second]) => [
    moving({ seconds: 4, to: { x: -16 } }, fill(second, circle(100, 198, 62))),
    fill(main, circle(104, 194, 33), 'M38 304q4 -66 66 -66t66 66Z'),
    moving(
      { seconds: 4, to: { x: 5 } },
      fill(ink, 'M104 161a33 33 0 0 1 0 66q-15 -33 0 -66Z'),
    ),
  ],
}

/** A portrait cut out of paper, on a nail in the wall. */
const portrait: Drawing = {
  top: 134,
  draw: ([, ink, main, second], random) => {
    const hasHat = random() < 0.5
    return [
      moving(
        {
          seconds: 2.6,
          from: { turn: -4 },
          to: { turn: 4 },
          around: [100, 138],
        },
        line(ink, 2, 'M66 172L100 139L134 172'),
        fill(main, oval(100, 224, 57, 66)),
        fill(second, oval(100, 224, 46, 55)),
        fill(
          ink,
          // Shoulders and neck, then a head that looks to the left.
          'M61 254Q70 240 92 236V222H113V236Q132 240 139 254Q124 279 100 279Q76 279 61 254Z',
          'M84 196Q86 180 104 180Q124 181 123 202Q122 222 108 227Q92 230 88 224Q85 220 87 216L81 211Q84 204 84 196Z',
          hasHat ? 'M84 188V172H122V188H131V193H75V188Z' : circle(125, 194, 10),
        ),
      ),
      fill(ink, circle(100, 139, 4.5)),
    ]
  },
}

/** The steps of a life, from a small circle to a big one. */
const footprints: Drawing = {
  top: 138,
  draw: ([, ink, main, second], random) => {
    const bend = 20 + random() * 20
    const path = `M28 280C${70 + bend} 286 ${40 - bend / 2} 226 92 226S${130 + bend / 2} 200 146 178`
    return [
      { ...line(second, 5, path), dashes: '1 12' },
      fill(second, circle(28, 280, 9), circle(92, 226, 13)),
      fill(ink, circle(28, 280, 4), circle(92, 226, 6)),
      moving(
        { seconds: 1.8, to: { grow: 1.08 }, around: [150, 178] },
        fill(main, circle(150, 178, 33)),
      ),
      fill(
        ink,
        circle(150, 170, 10),
        'M130 196q2 -16 20 -16t20 16q-20 12 -40 0Z',
      ),
    ]
  },
}

// ------------------------------------------------ science and nature

/** A tree that grows by one rule. */
const tree: Drawing = {
  top: 126,
  draw: ([, , main, second], random) => {
    const branches = ['', '', '', '', '', '']
    let berries = ''
    const grow = (
      x: number,
      y: number,
      angle: number,
      length: number,
      left: number,
    ) => {
      const end = at(x, y, angle, length)
      branches[left] += `M${x.toFixed(1)} ${y.toFixed(1)}L${end}`
      if (left === 0) {
        berries += `M${end}h0`
        return
      }
      const [endX, endY] = end.split(' ').map(Number)
      for (const side of [-1, 1]) {
        const turn = 16 + random() * 17
        grow(endX ?? x, endY ?? y, angle + side * turn, length * 0.77, left - 1)
      }
    }
    grow(100, 302, 0, 48, 5)
    return [
      moving(
        { seconds: 2.6, to: { turn: 3.5 }, around: [100, 300] },
        ...branches.map((d, left) => line(main, left * 0.9 + 0.5, d)),
        line(second, 5.2, berries),
      ),
    ]
  },
}

/** A butterfly that opens its wings. */
const butterfly: Drawing = {
  top: 138,
  draw: ([, ink, main, second], random) => {
    const spot = 7 + random() * 5
    const wing = (side: 1 | -1) => {
      const x = (distance: number) => 100 + side * distance
      return [
        fill(
          main,
          `M${x(2)} 214C${x(24)} 142 ${x(82)} 134 ${x(80)} 176C${x(78)} 208 ${x(36)} 222 ${x(2)} 220Z`,
        ),
        fill(
          second,
          `M${x(2)} 218C${x(40)} 220 ${x(66)} 234 ${x(54)} 264C${x(40)} 290 ${x(12)} 256 ${x(2)} 230Z`,
          circle(x(56), 172, spot),
          circle(x(34), 194, spot * 0.55),
        ),
        fill(main, circle(x(36), 250, spot * 0.7)),
      ]
    }
    return [
      moving(
        { seconds: 0.9, to: { widen: 0.62 }, around: [100, 216] },
        ...wing(-1),
        ...wing(1),
      ),
      line(ink, 2, 'M99 196Q92 172 80 164M101 196Q108 172 120 164'),
      fill(ink, leaf(100, 268, 0, 80, 9)),
    ]
  },
}

// ---------------------------------------------------------- philosophy

/** One gate inside the other. */
const gates: Drawing = {
  top: 138,
  draw: ([back, , main, second]) => [
    ...[0, 1, 2, 3, 4, 5].map((index) => {
      const x = 22 + index * 13
      const radius = 78 - index * 13
      return fill(
        index % 2 ? back : index % 4 ? second : main,
        `M${x} 310V${218 + index * 3}a${radius} ${radius} 0 0 1 ${radius * 2} 0V310Z`,
      )
    }),
    moving({ seconds: 4, to: { y: -40 } }, fill(main, circle(100, 291, 9))),
  ],
}

/** A labyrinth that keeps turning. */
const labyrinth: Drawing = {
  top: 138,
  draw: ([, , main, second], random) => [
    ...[0, 1, 2, 3, 4].map((index) => {
      const radius = 18 + index * 13.5
      const open = random() * 360
      const gap = 420 / radius
      return moving(
        {
          seconds: 5 + index,
          from: { turn: index % 2 ? 30 : -30 },
          to: { turn: index % 2 ? -50 : 50 },
          around: [100, 214],
        },
        line(
          index % 2 ? second : main,
          6,
          `M${at(100, 214, open + gap, radius)}A${radius} ${radius} 0 1 1 ${at(100, 214, open - gap, radius)}`,
        ),
      )
    }),
    fill(main, circle(100, 214, 7)),
  ],
}

// ------------------------------------------------------------ religion

/** A flower made of twelve petals, as in a church window or a mandala. */
const rosette: Drawing = {
  top: 132,
  draw: ([, , main, second]) => [
    line(main, 5, circle(100, 210, 72)),
    moving(
      { seconds: 8, to: { turn: 60 }, around: [100, 210] },
      ...[main, second].map((colour, half) =>
        fill(
          colour,
          repeat(6, (index) => {
            const angle = index * 60 + half * 30
            const [x, y] = at(100, 210, angle, 8).split(' ').map(Number)
            return leaf(x ?? 0, y ?? 0, angle, 56, 14)
          }),
        ),
      ),
    ),
    fill(main, circle(100, 210, 13)),
  ],
}

/** Small lights in the dark. */
const candles: Drawing = {
  top: 136,
  draw: ([, ink, main, second], random) => {
    const tops = [214, 194, 178, 200, 220].map((y) => y + random() * 12)
    return [
      moving(
        { seconds: 2.2, from: { opacity: 0.14 }, to: { opacity: 0.3 } },
        fill(
          main,
          ...tops.map((y, index) => circle(28 + index * 36, y - 16, 24)),
        ),
      ),
      fill(
        ink,
        ...tops.map((y, index) => box(19 + index * 36, y, 18, 300 - y)),
      ),
      fill(
        second,
        ...tops.map(
          (y, index) => `M${19 + index * 36} ${y}h18v9q-4 9 -7 0t-6 5t-5 -6Z`,
        ),
      ),
      ...tops.map((y, index) =>
        moving(
          {
            seconds: 0.5 + (index % 3) * 0.13,
            from: { turn: -5 },
            to: { turn: 6, grow: 1.1 },
            around: [28 + index * 36, y],
          },
          fill(main, leaf(28 + index * 36, y - 1, 0, 30, 9)),
        ),
      ),
    ]
  },
}

// ------------------------------------------------- language and learning

// The letters are outlines, so they need no font: A, अ, ß, ñ and 字.
const LETTERS = {
  a: 'M44.9 -2 37.3 -24.4H16.7L8.7 -2H16.5V0H0.6V-2H5.5L32 -73.4H40.6L66.8 -2H71.6V0H37.5V-2ZM27.5 -54 17.7 -26.7H36.5Z',
  hindi:
    'M56.9 -43.7V-42.1H49.1V0H38.1V-16.9H32.4V-16.6Q32.4 -10.2 27.5 -6.9Q22.5 -3.7 14.5 -3.7Q0.7 -3.7 0.7 -14.7Q0.7 -17.8 2.4 -19.7Q4.1 -21.7 6.8 -21.7Q9.4 -21.7 11 -20.2Q12.5 -18.7 12.5 -16.6Q12.5 -14.5 11.3 -13.3Q10.1 -12 8.7 -11.7Q5.1 -10.7 5.1 -9Q5.1 -7.4 7.1 -6.5Q9 -5.5 11.5 -5.5Q21.1 -5.5 21.1 -16.6Q21.1 -21.4 18.8 -23.9Q16.5 -26.5 10.9 -26.5H9.8V-28.1H10.9Q19.1 -28.1 19.1 -36.1Q19.1 -42.1 13.4 -42.1Q10.6 -42.1 8.3 -40.3L7.7 -41.4Q11.9 -44.6 18 -44.6Q24 -44.6 26.9 -42.4Q29.7 -40.1 29.7 -36.7Q29.7 -29.8 20.5 -27.8V-27.5Q25.4 -27.2 28.5 -24.9Q31.7 -22.6 32.2 -18.5H38.1V-42.1H33.7V-43.7Z',
  german:
    'M19.6 0.6V-10.8H20.4Q23.6 -0.8 30.7 -0.8Q36.6 -0.8 36.6 -5Q36.6 -7 34.9 -8.3Q33.3 -9.5 30.9 -10.4Q28.5 -11.3 26.1 -12.4Q23.7 -13.5 22 -15.9Q20.4 -18.2 20.4 -21.3Q20.4 -24.4 21.5 -26.7Q22.7 -28.9 24.4 -30.6Q26.1 -32.3 27.8 -33.9Q31.8 -37.8 31.8 -41.2Q31.8 -44.6 29.6 -46.3Q27.5 -48.1 23.3 -48.1Q19.1 -48.1 17.6 -45.6Q16.1 -43.1 16.1 -38.7V0H-0.7V-1.2H4.2V-30Q4.2 -40.6 9.1 -45Q14 -49.5 22.6 -49.5Q28.6 -49.5 31.1 -47.2Q33.7 -44.9 33.7 -41.5Q33.7 -39.2 32.5 -37.1Q31.3 -34.9 29.9 -33.7Q28.5 -32.4 27.4 -30.7Q26.2 -29.1 26.2 -27.6Q26.2 -26.1 27.4 -25Q28.5 -23.9 30.3 -23.3Q32.1 -22.7 34.2 -21.6Q36.2 -20.6 38 -19.4Q39.8 -18.2 41 -15.9Q42.2 -13.5 42.2 -10.3Q42.2 -5.4 38.9 -2.4Q35.7 0.6 31.7 0.6Q27.6 0.6 24.4 -1.2Q23 -2 22.4 -2Q21 -2 20.4 0.6Z',
  spanish:
    'M0.8 -37.1H19.6V-30Q20.8 -33.5 23.4 -35.7Q26 -37.9 31.2 -37.9Q43.3 -37.9 43.3 -24.9V-1.4H47.7V0H25.6V-1.4H28.8V-26.8Q28.8 -31.4 28.2 -32.8Q27.5 -34.2 25.9 -34.2Q23.4 -34.2 21.5 -30.9Q19.6 -27.6 19.6 -22.9V-1.4H22.9V0H0.8V-1.4H5.1V-35.7H0.8ZM37.5 -55.4Q34.6 -43.9 29.2 -43.9Q26.5 -43.9 22.4 -45.5Q18.3 -47 16.8 -47Q13.8 -47 12.5 -43.8L11.5 -44.1Q13.3 -50 15.3 -52.8Q17.2 -55.5 20.7 -55.5Q22.8 -55.5 26.7 -54Q30.7 -52.4 32 -52.4Q35.4 -52.4 36.5 -55.7Z',
  chinese:
    'M41.5 -35.4 44.8 -38.6 50.4 -33.3Q50.2 -32.9 49.7 -32.8Q49.2 -32.7 48.4 -32.7Q47 -31.3 44.8 -29.7Q42.7 -28.1 40.8 -27.1L40.3 -27.5Q40.7 -28.6 41 -30Q41.4 -31.5 41.7 -32.9Q42 -34.4 42.1 -35.4ZM8.8 -38.4Q10.1 -35.3 10.2 -32.8Q10.2 -30.4 9.4 -28.7Q8.6 -26.9 7.3 -26.1Q6.4 -25.5 5.3 -25.5Q4.2 -25.5 3.2 -26.1Q2.2 -26.7 1.9 -27.8Q1.4 -29.4 2.2 -30.6Q3 -31.8 4.3 -32.4Q5.2 -32.9 6.1 -33.8Q7 -34.7 7.6 -35.9Q8.3 -37.1 8.2 -38.4ZM44.3 -35.4V-33.9H8.3V-35.4ZM21.4 -44.1Q25.2 -44 27.3 -43.2Q29.5 -42.3 30.3 -41.1Q31.1 -39.8 30.9 -38.5Q30.7 -37.2 29.8 -36.3Q28.9 -35.5 27.5 -35.4Q26.1 -35.3 24.5 -36.4Q24.4 -38.5 23.5 -40.5Q22.5 -42.5 21 -43.8ZM33 -27.7 36.3 -31 42 -26.1Q41.7 -25.7 41.2 -25.6Q40.8 -25.5 39.9 -25.4Q37.2 -23.7 33.8 -22Q30.4 -20.3 27.1 -19.2H26.3Q27.7 -20.3 29.1 -21.8Q30.5 -23.4 31.7 -25Q33 -26.6 33.6 -27.7ZM30.8 -20.5Q30.7 -19.3 29.1 -19.1V-2.5Q29.1 -0.4 28.5 1.1Q27.9 2.7 26.1 3.6Q24.2 4.5 20.4 4.8Q20.2 3.3 19.9 2.2Q19.6 1.2 18.8 0.5Q18 -0.3 16.8 -0.8Q15.7 -1.2 13.3 -1.7V-2.3Q13.3 -2.3 14.3 -2.3Q15.4 -2.2 16.9 -2.1Q18.5 -2 19.8 -1.9Q21.1 -1.9 21.6 -1.9Q22.3 -1.9 22.5 -2.1Q22.8 -2.3 22.8 -2.9V-21.2ZM44.2 -19Q44.2 -19 44.8 -18.5Q45.4 -18 46.3 -17.3Q47.3 -16.6 48.3 -15.7Q49.3 -14.8 50.2 -14.1Q50 -13.3 48.8 -13.3H2.7L2.2 -14.7H40.9ZM35.9 -27.7V-26.3H11.7L11.2 -27.7Z',
}

/** A letter on its place, going up and down. */
const letterAt = (
  outline: string,
  colour: string,
  [x, y]: readonly [x: number, y: number],
  rise: number,
  seconds: number,
): Shape =>
  moving(
    { seconds, from: { x, y }, to: { x, y: y + rise } },
    fill(colour, outline),
  )

/** Letters from five scripts and languages. */
const letters: Drawing = {
  top: 142,
  draw: ([, ink, main, second]) => [
    letterAt(LETTERS.a, main, [24, 226], -7, 1.7),
    letterAt(LETTERS.hindi, second, [112, 216], 7, 1.95),
    letterAt(LETTERS.german, second, [26, 288], -7, 2.2),
    letterAt(LETTERS.spanish, ink, [78, 286], 6, 2.45),
    letterAt(LETTERS.chinese, main, [132, 282], -7, 2.7),
  ],
}

const A_PLACE = { x: 48, y: 207, grow: 0.7 }
const HINDI_PLACE = { x: 108, y: 266, grow: 0.95 }

/** Two people talk in two languages. */
const talk: Drawing = {
  top: 138,
  draw: ([back, ink, main, second]) => [
    moving(
      { seconds: 1.6, from: { turn: -2 }, to: { turn: 3 }, around: [42, 236] },
      fill(
        main,
        'M20 158q0 -16 16 -16h78q16 0 16 16v48q0 16 -16 16H64l-22 20l2 -20h-8q-16 0 -16 -16Z',
      ),
      moving(
        { seconds: 1.6, from: A_PLACE, to: A_PLACE },
        {
          ...fill(back, LETTERS.a),
        },
      ),
    ),
    moving(
      { seconds: 2, from: { turn: 2 }, to: { turn: -3 }, around: [166, 290] },
      {
        ...fill(
          second,
          'M88 226q0 -14 14 -14h64q14 0 14 14v36q0 14 -14 14h-6l4 16l-22 -16h-40q-14 0 -14 -14Z',
        ),
        stroke: back,
        width: 5,
      },
      moving(
        { seconds: 2, from: HINDI_PLACE, to: HINDI_PLACE },
        fill(ink, LETTERS.hindi),
      ),
    ),
  ],
}

// ------------------------------------------------- essays and magazines

/** Somebody has something to say. */
const quotation: Drawing = {
  top: 146,
  draw: ([, , main, second]) =>
    [main, second].map((colour, index) =>
      moving(
        { seconds: 2.4, to: { y: index ? -14 : 14 } },
        fill(
          colour,
          `M${62 + index * 76} 172a28 28 0 1 0 6 52q-3 28 -28 40q52 -14 50 -66a28 28 0 0 0 -28 -26Z`,
        ),
      ),
    ),
}

/** A page comes out of a typewriter. */
const typewriter: Drawing = {
  top: 134,
  draw: ([back, ink, main, second], random) => {
    const paper = '#fffdf6'
    return [
      moving(
        { seconds: 1.6, from: { y: 6 }, to: { y: -6 } },
        fill(paper, box(58, 146, 84, 90)),
        line(
          '#23302f',
          2.4,
          repeat(
            6,
            (index) =>
              `M68 ${160 + index * 10}h${(34 + random() * 30).toFixed(1)}`,
          ),
        ),
      ),
      fill(
        main,
        box(34, 222, 132, 15),
        box(24, 225, 12, 9),
        box(164, 225, 12, 9),
      ),
      fill(second, 'M44 234H156L178 292H22Z'),
      line(
        second === ink ? back : ink,
        8.5,
        repeat(3, (row) =>
          repeat(8 - (row % 2), (key) =>
            dot(100 + (key - (7 - (row % 2)) / 2) * (13 + row), 249 + row * 13),
          ),
        ),
      ),
    ]
  },
}

// ------------------------------------------------------ arts and music

/** Three shapes in balance. */
const balance: Drawing = {
  top: 136,
  draw: ([, ink, main, second]) => [
    { ...line(main, 22, 'M34 278L166 150'), flat: true },
    moving(
      { seconds: 3.4, to: { x: 18, y: 34 } },
      fill(second, circle(60, 172, 30)),
    ),
    moving({ seconds: 2.6, to: { x: -30 } }, fill(ink, box(112, 236, 64, 44))),
  ],
}

/** Notes jump off the keys of a piano. */
const piano: Drawing = {
  top: 136,
  draw: ([, , main, second], random) => {
    const note = (x: number, y: number, colour: string, seconds: number) =>
      moving(
        { seconds, from: { y: 5 }, to: { y: -5, turn: 4 }, around: [x, y] },
        fill(colour, oval(x, y, 12, 9, -20)),
        line(colour, 4, `M${x + 10} ${y - 3}V${y - 46}q2 12 16 16`),
      )
    return [
      note(44, 216 - random() * 8, main, 1.3),
      note(104, 204 - random() * 8, second, 1.7),
      note(150, 220 - random() * 6, main, 1.5),
      fill('#111111', box(8, 232, 184, 68)),
      fill(
        '#fffdf6',
        repeat(7, (key) => box(10 + key * 26, 234, 24, 66)),
      ),
      fill(
        '#111111',
        repeat(6, (key) => (key === 2 ? '' : box(28 + key * 26, 236, 15, 38))),
      ),
    ]
  },
}

// ------------------------------------------------- rare and early books

/** A big first letter in a frame, as in a book from 1500. */
const initial: Drawing = {
  top: 140,
  draw: ([, ink, gold, dark], random, title) => {
    const first =
      /[\p{L}\p{N}]/u.exec(title.replace(/^(?:the|an?) /i, ''))?.[0] ?? ''
    const leaves = (group: number) =>
      repeat(6, (index) => {
        const place = index * 3 + group
        return leaf(
          58 + (place % 6) * 17,
          160 + Math.floor(place / 6) * 42 + 9,
          random() * 180,
          18,
          7,
        )
      })
    return [
      line(gold, 2, box(14, 10, 172, 280)),
      { ...fill(dark, box(42, 144, 116, 126)), stroke: gold, width: 4 },
      ...[0, 1, 2].map((group) =>
        moving(
          { seconds: 2 + group * 0.5, to: { y: -5 } },
          { ...fill(gold, leaves(group)), opacity: 0.55 },
        ),
      ),
      {
        kind: 'letter',
        text: first.toUpperCase(),
        x: 100,
        y: 245,
        size: 108,
        fill: ink,
      },
    ]
  },
}

/** Gold on an old leather binding. */
const binding: Drawing = {
  top: 140,
  draw: ([, ink, gold, dark], random) => {
    const petals = 6 + Math.floor(random() * 3) * 2
    return [
      line(gold, 2, box(14, 10, 172, 280)),
      fill(gold, 'M22 282V250Q50 254 54 282Z', 'M178 282V250Q150 254 146 282Z'),
      {
        ...fill(dark, 'M100 144L158 210L100 276L42 210Z'),
        stroke: gold,
        width: 4,
      },
      moving(
        { seconds: 6, to: { turn: 60 }, around: [100, 210] },
        fill(
          gold,
          repeat(petals, (index) =>
            leaf(100, 210, (index * 360) / petals, 38, 10),
          ),
        ),
      ),
      fill(ink, circle(100, 210, 9)),
    ]
  },
}

// -------------------------------------------------------- india and asia

/** A flower of three layers, as on a floor or a textile. */
const mandala: Drawing = {
  top: 124,
  draw: ([back, ink, main, second]) => [
    ...[main, second, ink].map((colour, ring) =>
      moving(
        { seconds: 6, to: { turn: ring % 2 ? -22 : 22 }, around: [100, 212] },
        fill(
          colour,
          repeat(16, (index) =>
            leaf(
              100,
              212,
              index * 22.5 + ring * 11,
              86 - ring * 24,
              13 - ring * 3,
            ),
          ),
        ),
      ),
    ),
    fill(back, circle(100, 212, 11)),
  ],
}

/** A lotus on quiet water. */
const lotus: Drawing = {
  top: 136,
  draw: ([, ink, main, second], random) => [
    moving(
      { seconds: 5, from: { y: 6 }, to: { y: -4 } },
      fill(second, circle(100, 188, 46)),
    ),
    ...([-1, 1] as const).map((side) =>
      moving(
        { seconds: 3, to: { turn: side * 7 }, around: [100, 258] },
        fill(
          main,
          leaf(100, 258, side * 76, 74, 15),
          leaf(100, 258, side * 26, 78, 17),
        ),
        fill(ink, leaf(100, 258, side * 52, 78, 16)),
      ),
    ),
    fill(main, leaf(100, 260, 0, 84, 20)),
    ...[0, 1].map((index) =>
      moving(
        { seconds: 2.2 + index * 0.6, from: { x: -6 }, to: { x: 8 } },
        line(
          ink,
          2.4,
          `M${24 + random() * 14 + index * 16} ${268 + index * 13}H${166 - random() * 14 - index * 14}`,
        ),
      ),
    ),
  ],
}

// ------------------------------------------------------- law and politics

/** Scales that look for a balance. */
const scales: Drawing = {
  top: 132,
  draw: ([, ink, main, second]) => [
    fill(main, box(96, 150, 8, 126), box(60, 276, 80, 10)),
    moving(
      {
        seconds: 2.8,
        from: { turn: -8 },
        to: { turn: 8 },
        around: [100, 164],
      },
      fill(main, box(36, 161, 128, 6)),
      line(ink, 2, 'M44 165l-22 54h44ZM156 165l-22 54h44Z'),
      fill(
        second,
        'M18 219h52a26 20 0 0 1 -52 0Z',
        'M130 219h52a26 20 0 0 1 -52 0Z',
      ),
    ),
    fill(main, circle(100, 149, 9)),
  ],
}

/** The hammer of a judge. */
const gavel: Drawing = {
  top: 136,
  draw: ([, ink, main, second]) => [
    fill(second, box(92, 278, 92, 12), box(102, 266, 72, 13)),
    moving(
      { seconds: 0.9, from: { turn: -10 }, to: { turn: 9 }, around: [28, 262] },
      line(ink, 11, 'M30 262L122 208'),
      fill(
        main,
        polygon(
          [
            [84, 188],
            [160, 188],
            [160, 228],
            [84, 228],
          ],
          59.5,
          [122, 208],
        ),
      ),
      fill(
        second,
        polygon(
          [
            [92, 185],
            [100, 185],
            [100, 231],
            [92, 231],
          ],
          59.5,
          [122, 208],
        ),
        polygon(
          [
            [144, 185],
            [152, 185],
            [152, 231],
            [144, 231],
          ],
          59.5,
          [122, 208],
        ),
      ),
    ),
  ],
}

// ------------------------------------------------------------- the styles

const colours = (...sets: Colours[]) => sets

export const KNOWLEDGE = {
  history: {
    font: 'abril',
    size: 14,
    colours: colours(
      ['#a4161a', '#fff1dc', '#f2b134', '#6b0d12'],
      ['#1e2a4a', '#f7ead0', '#d8a24a', '#0f1730'],
      ['#f0d9a8', '#3a1c10', '#c0452b', '#7a3b22'],
      ['#2f5547', '#fbf1da', '#e39a3b', '#1b3a2f'],
    ),
    drawings: [temple, castle, hourglass],
  },
  biography: {
    font: 'dmSerif',
    size: 13,
    colours: colours(
      ['#efe9fb', '#2a1a4a', '#7a4fd0', '#f2a65a'],
      ['#14424a', '#f3fbf8', '#f2a65a', '#e4572e'],
      ['#ffcf56', '#2a1f0a', '#d1495b', '#1f4e5f'],
      ['#dbe7d4', '#1f3324', '#2f7a63', '#e2844f'],
    ),
    drawings: [profile, portrait, footprints],
  },
  'science-and-nature': {
    font: 'dmSerif',
    size: 13.5,
    colours: colours(
      ['#f5f1d6', '#173a2a', '#23784f', '#d2552e'],
      ['#12343b', '#eaf7ee', '#7fd1ae', '#f4c95d'],
      ['#dceaf7', '#152c4a', '#2f6bb0', '#ef8354'],
      ['#3b2a57', '#f8f0ff', '#f2a7c3', '#ffd37a'],
    ),
    drawings: [tree, butterfly],
  },
  philosophy: {
    font: 'cinzel',
    size: 12,
    centred: true,
    colours: colours(
      ['#d9d4f2', '#231a4d', '#4c3fa0', '#8f82d8'],
      ['#22324a', '#f3ead8', '#d9b779', '#4e6a8f'],
      ['#f0f0ec', '#1c2b2b', '#c05b3c', '#7c9b97'],
      ['#123f3a', '#f0f7ee', '#e6c36a', '#3f8276'],
    ),
    drawings: [gates, labyrinth],
  },
  religion: {
    font: 'marcellus',
    size: 13,
    centred: true,
    colours: colours(
      ['#34277a', '#fff6e0', '#ffcf5c', '#8f82e8'],
      ['#0f4a3c', '#fff6e0', '#ffb84d', '#4fae8f'],
      ['#6e1f3a', '#fff2e6', '#f7c56b', '#d9728f'],
      ['#f5e6cf', '#3b2313', '#b5502c', '#d9a441'],
    ),
    drawings: [rosette, candles],
  },
  'language-and-learning': {
    font: 'abril',
    size: 13.5,
    colours: colours(
      ['#fff0c9', '#1f2a5a', '#e4532f', '#2f7f8f'],
      ['#253a8e', '#ffffff', '#ffcf4a', '#ff8a6b'],
      ['#c23f28', '#fff6e8', '#ffe08a', '#5c1420'],
      ['#d3ece6', '#123c3c', '#0f7f79', '#f0803c'],
    ),
    drawings: [letters, talk],
  },
  'essays-and-magazines': {
    font: 'literata',
    size: 14,
    colours: colours(
      ['#e8dcc0', '#23302f', '#d2452d', '#23302f'],
      ['#0f5257', '#f3fbf8', '#ffb74a', '#f3fbf8'],
      ['#dfe3f3', '#23264a', '#5a62c9', '#ee8a5b'],
      ['#5a2a3c', '#fff0ea', '#f2a48c', '#f7d9a6'],
    ),
    drawings: [quotation, typewriter],
  },
  'arts-and-music': {
    font: 'oswald',
    size: 13.5,
    capitals: true,
    colours: colours(
      ['#f4f4f0', '#111111', '#e4002b', '#1746a2'],
      ['#d10027', '#ffffff', '#111111', '#ffd400'],
      ['#1746a2', '#ffffff', '#ffd400', '#e4002b'],
      ['#ffd400', '#111111', '#1746a2', '#e4002b'],
    ),
    drawings: [balance, piano],
  },
  'rare-and-early-books': {
    font: 'cinzel',
    size: 12,
    centred: true,
    colours: colours(
      ['#4a1220', '#f8e8c4', '#e2b04a', '#7d2335'],
      ['#12324a', '#f8e8c4', '#e2b04a', '#1f567b'],
      ['#1d3b2a', '#f8e8c4', '#e2b04a', '#2f6446'],
      ['#3b2a1c', '#f8e8c4', '#dba04a', '#644428'],
    ),
    drawings: [initial, binding],
  },
  'india-and-asia': {
    font: 'rozha',
    size: 14,
    centred: true,
    colours: colours(
      ['#ff7a1a', '#3d0c2e', '#c2185b', '#ffd45e'],
      ['#7a0f4f', '#ffe7b8', '#ff8c2b', '#f9c440'],
      ['#0b6e69', '#fff1cf', '#ff9d3c', '#f5d063'],
      ['#fbe3b0', '#4a1330', '#d13c6a', '#f0962e'],
    ),
    drawings: [mandala, lotus],
  },
  'law-and-politics': {
    font: 'dmSerif',
    size: 14,
    colours: colours(
      ['#243b6b', '#fff3d9', '#f0c05a', '#4a68a5'],
      ['#eee3d0', '#2a1a12', '#a43a2a', '#c9a36a'],
      ['#5b2a4d', '#ffeef6', '#f2b56b', '#87487a'],
      ['#1f4b45', '#f4f6e6', '#e2a24d', '#3f7f74'],
    ),
    drawings: [scales, gavel],
  },
} satisfies Record<string, Style>
