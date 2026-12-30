import {
  at,
  box,
  circle,
  dot,
  fill,
  leaf,
  line,
  moving,
  polygon,
  repeat,
} from '../shapes'
import type { Drawing } from './style'

const WHITE = '#fffaf0'
const RED = '#d8322a'
const VIOLET = '#6a3fb0'
const VEIL = '#0d0605'

const wave = (x: number, y: number) =>
  `M${x} ${y}q15 -13 30 0${'t30 0'.repeat(9)}V310H${x}Z`

/** A bent claw at the end of a finger that points this way. */
const claw = (x: number, y: number, angle: number) =>
  `M${at(x, y, angle + 90, 8)}Q${at(x, y, angle + 22, 24)} ${at(x, y, angle - 32, 34)}Q${at(x, y, angle - 28, 12)} ${at(x, y, angle - 90, 8)}Z`

/** A hand with claws rises from the sea over a ship with a dragon's head. */
export const clawAndShip: Drawing = {
  top: 118,
  draw: ([, ink, main, second], random) => [
    moving(
      { seconds: 2.6, from: { turn: 3 }, to: { turn: -4 }, around: [176, 300] },
      line(
        second,
        17,
        'M152 252L130 202L104 190M160 240L144 170L112 150M172 238L172 154L146 130M184 244L198 178L186 146',
      ),
      fill(second, circle(166, 254, 27), 'M140 254H192L200 310H138Z'),
      fill(
        ink,
        claw(104, 190, 262),
        claw(112, 150, 258),
        claw(146, 130, 266),
        claw(186, 146, 296),
      ),
    ),
    moving(
      {
        seconds: 1.8,
        from: { turn: -5 },
        to: { turn: 5, y: 3 },
        around: [62, 268],
      },
      line(ink, 3.4, 'M58 206V256'),
      fill(main, 'M34 212H82Q88 228 82 244H34Q40 228 34 212Z'),
      random() < 0.5
        ? line(ink, 4.5, 'M49 214q5 14 0 28M67 214q5 14 0 28')
        : line(ink, 4.5, 'M38 222H84M38 233H84'),
      fill(
        ink,
        'M10 240Q6 226 16 224Q12 232 20 238Q32 264 60 264Q88 264 98 236Q96 226 104 220L122 226Q120 232 112 232Q110 280 60 282Q22 280 10 240Z',
      ),
      line(
        main,
        9,
        repeat(5, (index) =>
          dot(28 + index * 16, 262 - (index - 2) ** 2 * 2.6),
        ),
      ),
      fill(main, circle(106, 226, 2.2)),
    ),
    moving(
      { seconds: 2.2, to: { x: -20 } },
      fill(second, wave(-30, 274 + random() * 4)),
    ),
  ],
}

/** A cabin at a pond that shows everything twice. */
export const cabinAtPond: Drawing = {
  top: 130,
  draw: ([back, ink, main, second], random) => {
    const shore = 222
    const pines = [14, 34, 58, 156, 178, 196].map(
      (x) => [x, 44 + random() * 36] as const,
    )
    // The same scene stands on the shore (1) and upside down in the water (-1).
    const scene = (up: 1 | -1) => {
      const y = (height: number) => shore - up * height
      return [
        fill(main, circle(76, y(52), 22)),
        fill(
          second,
          ...pines.map(([x, height]) =>
            polygon([
              [x - 15, y(0)],
              [x, y(height)],
              [x + 15, y(0)],
            ]),
          ),
        ),
        fill(
          ink,
          polygon([
            [90, y(0)],
            [90, y(30)],
            [82, y(28)],
            [112, y(58)],
            [142, y(28)],
            [134, y(30)],
            [134, y(0)],
          ]),
          polygon([
            [122, y(40)],
            [122, y(62)],
            [130, y(62)],
            [130, y(32)],
          ]),
        ),
        fill(
          main,
          polygon([
            [98, y(12)],
            [98, y(24)],
            [108, y(24)],
            [108, y(12)],
          ]),
        ),
      ]
    }
    return [
      ...scene(1),
      { ...fill(second, box(0, shore, 200, 78)), opacity: 0.35 },
      ...scene(-1).map((shape) => ({ ...shape, opacity: 0.6 })),
      moving(
        { seconds: 2.6, from: { x: -10 }, to: { x: 10 } },
        line(
          back,
          3,
          repeat(
            6,
            (index) =>
              `M${10 + ((index * 53) % 90)} ${236 + index * 11}h${56 + ((index * 31) % 50)}`,
          ),
        ),
      ),
      fill(ink, box(0, shore - 2, 200, 4)),
      moving(
        {
          seconds: 3,
          from: { opacity: 0.9 },
          to: { x: 5, y: -4, opacity: 0.4 },
        },
        line(ink, 3, 'M126 154q-6 -6 0 -10t2 -8'),
      ),
    ]
  },
}

/** The sun rises behind a veil. The field is a song: its notes are cotton. */
export const sunBehindVeil: Drawing = {
  top: 134,
  draw: ([, ink, main, second], random) => {
    const row = (index: number) =>
      `M-6 ${246 + index * 12}Q60 ${230 + index * 12} 110 ${242 + index * 12}T206 ${238 + index * 12}`
    const lift = Math.round(random() * 2) * 6
    const notes = [
      [44, 266],
      [84, 256 + lift],
      [132, 262],
      [170, 274 - lift],
    ] as const
    return [
      line(second, 2.4, circle(112, 214, 68), circle(112, 214, 78)),
      fill(main, circle(112, 214, 58)),
      fill(second, 'M0 300V236Q60 220 110 232T200 228V300Z'),
      line(ink, 1.3, repeat(5, row)),
      line(ink, 3, ...notes.map(([x, y]) => `M${x + 8} ${y}v-34`)),
      line(ink, 7, `M140 ${262 - 34}L178 ${240 - lift}`),
      fill(
        ink,
        ...notes.map(
          ([x, y]) =>
            circle(x - 5, y + 1, 7) +
            circle(x + 4, y + 1, 7) +
            circle(x, y - 6, 7),
        ),
      ),
      moving(
        { seconds: 5, from: { x: 14 }, to: { x: -40 } },
        {
          ...fill(VEIL, 'M-60 0H96Q84 60 100 120T92 220T104 300H-60Z'),
          opacity: 0.45,
        },
        {
          ...fill(
            VEIL,
            'M96 0Q84 60 100 120T92 220T104 300H86Q74 220 84 150T82 0ZM58 0Q50 90 62 170T56 300H40Q48 200 38 120T44 0ZM22 0Q14 90 24 170T18 300H4Q12 200 2 120T8 0Z',
          ),
          opacity: 0.3,
        },
      ),
    ]
  },
}

/** The hours of a clock fall into a spiral. */
export const clockSpiral: Drawing = {
  top: 127,
  draw: ([, ink, main, second], random) => {
    const [x, y] = [100, 216]
    // One hour further in, the spiral is a little smaller. It starts below.
    const reach = (hour: number) => 80 * 0.955 ** hour
    const wedge = (hour: number) => {
      const [angle, far] = [hour * 30, reach(hour) * 0.93]
      const [half, near] = hour % 3 === 0 ? [3.4, far * 0.76] : [2, far * 0.86]
      return polygon(
        [
          [x - half * far * 0.018, y - far],
          [x + half * far * 0.018, y - far],
          [x + half * near * 0.018, y - near],
          [x - half * near * 0.018, y - near],
        ],
        angle,
        [x, y],
      )
    }
    const turn = random() * 60
    return [
      moving(
        { seconds: 6, to: { turn: 30, grow: 1.04 }, around: [x, y] },
        line(
          second,
          2.4,
          `M${at(x, y, -210, reach(-7))}`,
          repeat(20, (step) => {
            const hour = step * 2 - 5
            const size = Math.round(reach(hour - 1))
            return `A${size} ${size} 0 0 1 ${at(x, y, hour * 30, reach(hour))}`
          }),
        ),
        fill(
          ink,
          repeat(32, (step) => wedge(step - 6)),
        ),
      ),
      moving(
        {
          seconds: 6,
          from: { turn },
          to: { turn: turn - 150 },
          around: [x, y],
        },
        fill(main, leaf(x, y + 8, 0, 66, 5)),
      ),
      moving(
        {
          seconds: 6,
          from: { turn: turn + 110 },
          to: { turn: turn + 60 },
          around: [x, y],
        },
        fill(main, leaf(x, y + 6, 0, 44, 7)),
      ),
      fill(main, circle(x, y, 6)),
    ]
  },
}

/** An open window over the roofs and the dome of an Italian town. */
export const windowInItaly: Drawing = {
  top: 132,
  draw: ([back, ink, main, second], random) => {
    const swallow = (x: number, y: number) =>
      `M${x} ${y}q6 -7 10 0q4 -7 10 0q-7 -2 -10 4q-3 -6 -10 -4Z`
    const shutter = (side: 1 | -1) => {
      const x = (distance: number) => 100 + side * distance
      return moving(
        {
          seconds: 3.2,
          from: { widen: 1 },
          to: { widen: 0.8 },
          around: [x(53), 200],
        },
        fill(
          second,
          polygon([
            [x(53), 136],
            [x(90), 132],
            [x(90), 276],
            [x(53), 266],
          ]),
        ),
        line(
          back,
          2.4,
          repeat(
            9,
            (row) => `M${x(60)} ${150 + row * 12.5}L${x(83)} ${149 + row * 13}`,
          ),
        ),
      )
    }
    return [
      fill('#c4ebee', box(48, 136, 104, 130)),
      moving(
        { seconds: 3, to: { x: 14, y: -5 } },
        fill(ink, swallow(56, 164), swallow(106 + random() * 8, 154)),
      ),
      fill(second, leaf(60, 256, 0, 60, 8)),
      fill(
        WHITE,
        box(124, 180, 14, 70),
        box(64, 212, 46, 40),
        'M106 266V240L118 230L130 240V266ZM130 266V246H152V266Z',
      ),
      fill(
        main,
        'M121 180L131 162L141 180Z',
        'M64 210Q64 178 87 170Q110 178 110 210Z',
        box(84, 156, 6, 16),
        'M102 242L118 228L134 242ZM128 248L134 238H156V248Z',
        'M48 266V244L62 232L78 246H90L98 254V266Z',
      ),
      line(WHITE, 2, 'M87 172V210M87 172Q73 184 74 210M87 172Q101 184 100 210'),
      fill(
        ink,
        box(128, 188, 6, 9),
        circle(76, 222, 3),
        circle(87, 222, 3),
        circle(98, 222, 3),
      ),
      line(ink, 6, box(48, 136, 104, 130)),
      shutter(-1),
      shutter(1),
      fill(ink, box(38, 266, 124, 9)),
      fill(back, 'M118 248H138L134 266H122Z'),
      line(ink, 1.6, 'M118 248H138L134 266H122Z'),
      line(
        VIOLET,
        8,
        repeat(6, (index) => dot(118 + index * 4.4, 243 - (index % 3) * 6)),
      ),
    ]
  },
}

/** An island like a skull. The treasure is where one eye should be. */
export const skullIsland: Drawing = {
  top: 130,
  draw: ([back, ink, main, second], random) => {
    const palm = (x: number, y: number, seconds: number) =>
      moving(
        { seconds, from: { turn: -4 }, to: { turn: 6 }, around: [x, y] },
        line(ink, 3.6, `M${x} ${y}q-3 -14 2 -24`),
        fill(
          second,
          repeat(5, (index) => leaf(x + 2, y - 24, -110 + index * 55, 19, 4)),
        ),
      )
    const island =
      'M42 218C42 184 70 168 100 168S158 184 158 218C158 234 150 242 145 248L141 280Q100 298 59 280L55 248C50 242 42 234 42 218Z'
    return [
      moving(
        { seconds: 2.6, from: { opacity: 0.7 }, to: { opacity: 0.3 } },
        line(main, 13, island),
      ),
      line(back, 8, island),
      fill(main, island),
      palm(76, 178, 2.2),
      palm(124, 176, 2.7),
      ...(random() < 0.6 ? [palm(100, 174, 1.9)] : []),
      fill(back, circle(76, 222, 15), 'M100 238L107 254H93Z'),
      line(back, 3.4, 'M84 270V284M100 272V287M116 270V284'),
      line(
        ink,
        3,
        dot(64, 264),
        dot(72, 257),
        dot(82, 256),
        dot(114, 248),
        dot(118, 240),
      ),
      moving(
        {
          seconds: 1.5,
          from: { grow: 0.94 },
          to: { grow: 1.1 },
          around: [124, 222],
        },
        line(RED, 8, 'M113 211L135 233M135 211L113 233'),
      ),
    ]
  },
}

/** A lamp on the river. It is a boat, and the flame is its sail. */
export const lampBoat: Drawing = {
  top: 134,
  draw: ([, ink, main, second], random) => [
    { ...fill(WHITE, circle(100, 218, 66)), opacity: 0.4 },
    fill(second, box(0, 226, 200, 74)),
    moving(
      { seconds: 2.4, from: { x: -5 }, to: { x: 6 } },
      line(main, 4, 'M80 268H120M88 278H126M84 288H108'),
      {
        ...line(WHITE, 2.4, 'M10 244H44M150 238H186M20 276H58M146 270H182'),
        opacity: 0.5,
      },
    ),
    moving(
      {
        seconds: 2.6,
        from: { y: -3, turn: -3 },
        to: { y: 3, turn: 3 },
        around: [100, 250],
      },
      moving(
        {
          seconds: 1.4,
          from: { turn: -3 },
          to: { turn: 5, grow: 0.95 },
          around: [100, 238],
        },
        fill(main, leaf(100, 240, random() * 6 - 3, 98, 25)),
        fill(WHITE, leaf(100, 239, 0, 50, 11)),
      ),
      line(
        '#f7b733',
        10,
        repeat(7, (index) =>
          dot(64 + index * 12, 240 - (index - 3) ** 2 * 0.7),
        ),
      ),
      fill(ink, 'M44 228Q100 250 156 228Q146 262 100 262T44 228Z'),
    ),
  ],
}

/** A machine on three legs burns down a village. */
export const threeLegs: Drawing = {
  top: 128,
  draw: ([, ink, main, second], random) => {
    const house = (x: number, y: number, size: number) =>
      `M${x} 300V${y}l${size / 2} ${-size / 2}l${size / 2} ${size / 2}V300Z`
    return [
      fill(second, 'M0 300V262Q60 240 120 258T200 248V300Z'),
      moving(
        { seconds: 1.1, from: { opacity: 1 }, to: { opacity: 0.55 } },
        fill(main, 'M92 162L4 276L44 292Z'),
      ),
      moving(
        {
          seconds: 2.8,
          from: { turn: -2 },
          to: { turn: 3 },
          around: [130, 300],
        },
        line(
          ink,
          5,
          'M112 172L84 214L92 304M130 174L138 226L124 304M148 170L178 210L176 304',
        ),
        line(ink, 11, dot(84, 214), dot(138, 226), dot(178, 210)),
        fill(
          ink,
          'M80 168Q84 132 128 132T176 168Q128 188 80 168Z',
          box(120, 130, 16, 8),
        ),
        fill(main, circle(98, 160, 7)),
      ),
      fill(
        ink,
        house(2, 284, 22),
        house(26, 280 - random() * 6, 18),
        house(46, 286, 20),
        'M66 300V268L72 246L78 268V300Z',
        house(78, 286, 24),
        house(150, 288, 20),
        house(180, 284, 22),
      ),
    ]
  },
}
