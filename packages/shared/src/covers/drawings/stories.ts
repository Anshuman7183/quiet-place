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
import { NOVELS } from './novels'
import {
  crescent,
  isLight,
  eitherSide,
  farBird,
  oneOf,
  times,
  wave,
} from './parts'
import type { Colours, Drawing, Style } from './style'

// Black lines and white bubbles, as in printed comics.
const BLACK = '#14120a'
const WHITE = '#fffdf6'

// ------------------------------------------------------- short stories

/** A hand of small books, one for each story. */
const fan: Drawing = {
  top: 138,
  draw: ([, ink, main, second]) =>
    [second, main, ink, main, second].map((colour, index) =>
      moving(
        {
          seconds: 2.2,
          to: { turn: (index - 2) * 5 },
          around: [100, 286],
        },
        fill(
          colour,
          polygon(
            [
              [71, 148],
              [129, 148],
              [129, 258],
              [71, 258],
            ],
            -44 + index * 22,
            [100, 286],
          ),
        ),
      ),
    ),
}

/** Stories around a fire. */
const campfire: Drawing = {
  top: 134,
  draw: ([back, ink, main, second], random) => [
    fill(second, 'M0 300V282Q100 262 200 282V300Z'),
    line(ink, 11, 'M62 266L138 284M62 284L138 266'),
    moving(
      {
        seconds: 0.7,
        from: { grow: 0.94 },
        to: { grow: 1.05, turn: 3 },
        around: [100, 272],
      },
      fill(
        main,
        leaf(100, 274, 0, 108, 36),
        leaf(86, 272, -16, 74, 22),
        leaf(114, 272, 16, 74, 22),
      ),
    ),
    moving(
      {
        seconds: 0.5,
        from: { grow: 1.05 },
        to: { grow: 0.88, turn: -4 },
        around: [100, 272],
      },
      fill(second, leaf(100, 273, 0, 72, 23)),
      fill(back, leaf(100, 273, 0, 38, 13)),
    ),
    ...[0, 1, 2].map((group) =>
      moving(
        {
          seconds: 1.2 + group * 0.4,
          from: { y: 8 },
          to: { y: -8, x: 5 - group * 5 },
        },
        line(
          main,
          4 - group * 0.7,
          repeat(4, () => dot(46 + random() * 108, 144 + random() * 46)),
        ),
      ),
    ),
  ],
}

// ------------------------------------------------------------ classics

/** Rays behind a rising sun. */
const rays: Drawing = {
  top: 118,
  draw: ([back, , main, second]) => {
    const ray = (index: number) => `M100 300L${at(100, 300, index * 14, 178)}`
    return [
      moving(
        { seconds: 5, to: { turn: 14 }, around: [100, 300] },
        line(
          second,
          5.5,
          repeat(6, (index) => ray(index * 2 - 5)),
        ),
        line(
          main,
          6.5,
          repeat(6, (index) => ray(index * 2 - 6)),
        ),
      ),
      fill(main, 'M44 300a56 56 0 0 1 112 0Z'),
      fill(back, 'M66 300a34 34 0 0 1 68 0Z'),
    ]
  },
}

/** A wreath of laurel around an open book. */
const laurel: Drawing = {
  top: 136,
  draw: ([, ink, main, second]) => {
    const side = (sign: 1 | -1) => [
      line(
        second,
        3,
        `M${at(100, 216, sign * 170, 62)}A62 62 0 0 ${sign === 1 ? 0 : 1} ${at(100, 216, sign * 28, 62)}`,
      ),
      fill(
        main,
        repeat(8, (index) => {
          const angle = sign * (160 - index * 18)
          const [x, y] = at(100, 216, angle, 62).split(' ').map(Number)
          return (
            leaf(x ?? 0, y ?? 0, angle - sign * 52, 25, 7) +
            leaf(x ?? 0, y ?? 0, angle - sign * 118, 21, 6)
          )
        }),
      ),
    ]
    return [
      moving({ seconds: 3, to: { turn: 5 }, around: [100, 284] }, ...side(-1)),
      moving({ seconds: 3, to: { turn: -5 }, around: [100, 284] }, ...side(1)),
      fill(
        ink,
        'M100 204Q86 194 68 198V236Q86 232 100 242Q114 232 132 236V198Q114 194 100 204Z',
      ),
      line(second, 2, 'M100 206V240'),
    ]
  },
}

// ------------------------------------------------------------- romance

/** Two circles that meet. */
const meeting: Drawing = {
  top: 144,
  draw: ([back, , main, second], random) => {
    const y = 206 + random() * 12
    const x = 78 + random() * 8
    const isDark = back < '#8'
    return [
      moving({ seconds: 3.4, to: { x: 17 } }, fill(main, circle(x, y, 58))),
      moving(
        { seconds: 3.4, to: { x: -17 } },
        {
          ...fill(second, circle(206 - x, y, 58)),
          blend: isDark ? 'screen' : 'multiply',
        },
      ),
    ]
  },
}

/** Two tulips that lean towards each other. */
const tulips: Drawing = {
  top: 138,
  draw: ([, ink, main, second]) =>
    ([-1, 1] as const).map((side) => {
      const x = 100 + side * 30
      return moving(
        {
          seconds: 2.6,
          from: { turn: side * 3 },
          to: { turn: side * -7 },
          around: [100 + side * 14, 300],
        },
        line(ink, 3.4, `M${100 + side * 14} 304Q${x + side * 10} 250 ${x} 196`),
        fill(ink, leaf(100 + side * 17, 292, side * 38, 62, 10)),
        fill(
          side === 1 ? main : second,
          leaf(x, 204, -24, 52, 16),
          leaf(x, 204, 24, 52, 16),
          leaf(x, 206, 0, 58, 19),
        ),
      )
    }),
}

// --------------------------------------------------------- mystery

/** Somebody looks through the keyhole. */
const keyhole: Drawing = {
  top: 130,
  draw: ([back, , main], random) => {
    const shift = random() * 4
    return [
      fill(main, circle(102, 197, 66)),
      fill(back, circle(102, 187, 24), 'M90 197h24l12 50H78Z'),
      moving({ seconds: 1.6, to: { x: 20 } }, fill(main, circle(92, 187, 9))),
      {
        ...fill(
          back,
          repeat(8, (index) => box(0, 134 + index * 18 + shift, 200, 2.2)),
        ),
        opacity: 0.55,
      },
    ]
  },
}

/** A fingerprint under a magnifying glass. */
const fingerprint: Drawing = {
  top: 136,
  draw: ([back, ink, main, second], random) => {
    const ridge = (index: number) => {
      const radius = 8 + index * 8.5
      const open = 150 + random() * 40
      return `M${at(86, 222, open + 18, radius)}A${radius} ${radius} 0 1 1 ${at(86, 222, open - 18, radius)}`
    }
    return [
      line(second === back ? ink : second, 3.6, repeat(8, ridge)),
      moving(
        { seconds: 3, to: { x: -44, y: 26 } },
        line(main, 13, 'M150 206L178 246'),
        { ...fill(ink, circle(128, 176, 32)), opacity: 0.18 },
        line(main, 7, circle(128, 176, 34)),
      ),
    ]
  },
}

// --------------------------------------------------- horror and gothic

/** The moon over black fir trees. */
const moonlight: Drawing = {
  top: 122,
  draw: ([, , moon, dark], random) => {
    let trees = 'M0 300'
    for (let x = 0; x < 200;) {
      const width = 14 + random() * 20
      const height = 40 + random() * 78
      trees += `L${x.toFixed(1)} ${(300 - height * 0.6).toFixed(1)}L${(x + width / 2).toFixed(1)} ${(270 - height).toFixed(1)}L${(x + width).toFixed(1)} ${(300 - height * 0.6).toFixed(1)}`
      x += width
    }
    return [
      moving(
        { seconds: 5, to: { x: -14, y: -12 } },
        fill(moon, circle(118 + random() * 22, 180, 44)),
      ),
      fill(dark, `${trees}L200 300Z`),
    ]
  },
}

/** A house on a hill where one light is on. */
const hauntedHouse: Drawing = {
  top: 136,
  draw: ([, ink, light, dark], random) => {
    const bat = (x: number, y: number) =>
      `M${x} ${y}q6 -9 13 0q7 -9 13 0q-8 1 -13 9q-5 -8 -13 -9Z`
    return [
      fill(light, circle(146, 178, 36)),
      fill(
        dark,
        'M0 300V282Q100 240 200 282V300Z',
        'M82 270V182L100 148L118 182V270Z',
        'M50 272V216L67 190L84 216V272Z',
        'M116 272V226L135 200L154 226V272Z',
      ),
      fill(light, box(95, 192, 10, 16)),
      ...[box(62, 226, 10, 15), box(130, 234, 10, 14)].map((pane, index) =>
        moving(
          { seconds: 0.9 + index, from: { opacity: 0.1 }, to: { opacity: 1 } },
          fill(light, pane),
        ),
      ),
      moving(
        { seconds: 1.4, to: { x: 14, y: 10 } },
        fill(ink, bat(20 + random() * 20, 156), bat(48, 178 - random() * 10)),
      ),
      moving({ seconds: 1.8, to: { x: -16, y: -6 } }, fill(ink, bat(158, 158))),
    ]
  },
}

// ------------------------------------------------ science fiction

/** Planets on their way around a sun. */
const orbits: Drawing = {
  top: 132,
  draw: ([, ink, sun, ring], random) => {
    const tilt = random() * 28 - 20
    const planet = (a: number, b: number, seconds: number, size: number) =>
      moving(
        { seconds, from: { x: -a }, to: { x: a } },
        moving(
          { seconds, from: { y: -b }, to: { y: b }, delay: -seconds / 2 },
          fill(ink, circle(100, 194, size)),
        ),
      )
    return [
      line(
        ring,
        1.6,
        repeat(5, (index) =>
          oval(100, 194, 32 + index * 19, 12 + index * 8, tilt),
        ),
      ),
      fill(sun, circle(100, 194, 25)),
      planet(58, 22, 3.2, 7),
      planet(90, 37, 5.6, 4.5),
    ]
  },
}

/** A rocket leaves a planet. */
const rocket: Drawing = {
  top: 134,
  draw: ([, ink, main, second], random) => [
    line(
      ink,
      2.4,
      repeat(16, () => dot(8 + random() * 184, 142 + random() * 120)),
    ),
    fill(second, circle(64, 344, 92)),
    line(main, 4, 'M-40 300Q70 236 170 306'),
    moving(
      {
        seconds: 1.8,
        from: { turn: 24 },
        to: { turn: 24, x: 8, y: -16 },
        around: [112, 208],
      },
      moving(
        {
          seconds: 0.2,
          from: { grow: 0.8 },
          to: { grow: 1.1 },
          around: [112, 236],
        },
        fill(main, leaf(112, 234, 180, 40, 13)),
      ),
      fill(second, 'M100 216L84 244L104 238Z', 'M124 216L140 244L120 238Z'),
      fill(ink, 'M112 158Q92 188 100 238H124Q132 188 112 158Z'),
      fill(main, circle(112, 200, 7)),
    ),
  ],
}

// ------------------------------------------------------------ children

const cloud = (x: number, y: number) =>
  circle(x, y, 13) +
  circle(x + 17, y - 7, 16) +
  circle(x + 36, y, 13) +
  box(x, y - 2, 36, 15)

/** Hills, a ball and confetti. */
const hills: Drawing = {
  top: 136,
  draw: ([, ink, main, second], random) => [
    fill(second, `M0 300V230Q50 ${190 - random() * 24} 100 228T200 218V300Z`),
    fill(main, 'M0 300V262Q60 230 120 262T200 256V300Z'),
    random() < 0.5
      ? fill(ink, 'M36 252V230L52 214L68 230V252H57V238H47V252Z')
      : fill(
          ink,
          repeat(1 + oneOf(random, 3), (index) => {
            const x = 42 + index * 19
            return `${box(x - 1.5, 232, 3, 22)}${oval(x, 226 + (index % 2) * 4, 7.5, 12)}`
          }),
        ),
    moving(
      { seconds: 4, to: { x: -26, y: -8 } },
      fill(main, circle(148 - random() * 20, 178, 24)),
    ),
    ...[0, 1, 2, 3, 4, 5].map((index) =>
      moving(
        { seconds: 1.3 + index * 0.2, to: { y: index % 2 ? -12 : 11 } },
        line(ink, 6 + random() * 6, dot(18 + index * 33, 158 + random() * 34)),
      ),
    ),
  ],
}

/** A hot-air balloon over the clouds. */
const balloon: Drawing = {
  top: 134,
  draw: ([, ink, main, second], random) => {
    const x = 100 + random() * 12
    const pattern = oneOf(random, 3)
    const birds = oneOf(random, 4)
    return [
      line(
        ink,
        2.6,
        repeat(birds, (index) =>
          farBird(
            [12, 164, 24, 170][index] ?? 0,
            150 + index * 12 + random() * 6,
          ),
        ),
      ),
      fill(second, 'M0 300V268Q54 238 108 270T200 262V300Z'),
      moving(
        { seconds: 3, from: { y: 4 }, to: { y: -5, x: 6 } },
        fill(
          main,
          `M${x - 42} 182a42 42 0 0 1 84 0q0 26 -30 50h-24q-30 -24 -30 -50Z`,
        ),
        fill(
          second,
          [
            `M${x - 17} 182a17 42 0 0 1 34 0q0 26 -11 50h-12q-11 -24 -11 -50Z`,
            `M${x - 42} 180h84q0 11 -5 22h-74q-5 -11 -5 -22Z`,
            repeat(5, (index) =>
              circle(x - 26 + index * 13, 172 + (index % 2) * 24, 7),
            ),
          ][pattern] ?? '',
        ),
        line(ink, 1.6, `M${x - 11} 232l2 14M${x + 11} 232l-2 14`),
        fill(ink, box(x - 10, 245, 20, 14)),
      ),
      moving(
        { seconds: 4.5, to: { x: 18 } },
        fill(ink, cloud(12, 228 + random() * 20)),
      ),
      moving({ seconds: 5.5, to: { x: -16 } }, fill(ink, cloud(146, 262))),
    ]
  },
}

/** A little boat on big waves. */
const boat: Drawing = {
  top: 136,
  draw: ([, ink, main, second], random) => {
    const gulls = 1 + oneOf(random, 4)
    const flag = eitherSide(random)
    return [
      line(
        ink,
        2.6,
        repeat(gulls, (index) =>
          farBird(
            (index % 2 ? 150 : 14) + random() * 14,
            152 + index * 14 + random() * 8,
          ),
        ),
      ),
      moving({ seconds: 2.4, to: { x: -20 } }, fill(second, wave(-60, 252))),
      moving(
        {
          seconds: 1.7,
          from: { turn: -4 },
          to: { turn: 5, y: -3 },
          around: [100, 262],
        },
        line(ink, 3.5, 'M100 142V240'),
        fill(second, `M100 142l${flag * -22} 6l${flag * 22} 6Z`),
        fill(main, 'M95 150V228H50Q86 196 95 150Z'),
        fill(second, 'M106 160Q136 190 144 228H106Z'),
        fill(ink, 'M46 236H156Q148 266 126 268H74Q52 264 46 236Z'),
      ),
      moving({ seconds: 2, to: { x: 22 } }, fill(main, wave(-90, 272))),
    ]
  },
}

/** A kite that pulls at its string. */
const kite: Drawing = {
  top: 134,
  draw: ([, ink, main, second], random) => {
    const side = eitherSide(random)
    const bows = 2 + oneOf(random, 2)
    const isSwapped = random() < 0.5
    const [one, other] = isSwapped ? [second, main] : [main, second]
    const x = 100 + side * 14
    return [
      moving(
        { seconds: 4.5, from: { x: 0 }, to: { x: side * -16 } },
        fill(ink, cloud(x - side * 70 - 18, 178 + random() * 34)),
      ),
      moving(
        { seconds: 5.5, from: { x: 0 }, to: { x: side * 14 } },
        fill(ink, cloud(x + side * 62 - 18, 256 + random() * 14)),
      ),
      moving(
        {
          seconds: 2.4,
          from: { turn: side * 14 },
          to: { turn: side * 24, y: 3 },
          around: [x, 196],
        },
        line(ink, 2.4, `M${x} 238q-14 14 0 28t0 34`),
        fill(
          other,
          repeat(bows, (index) => {
            const y = 252 + index * 16
            const middle = x + (index % 2 ? 2 : -6) + (index > 2 ? 5 : 0)
            return `M${middle - 11} ${y - 5}L${middle + 11} ${y + 5}V${y - 5}L${middle - 11} ${y + 5}Z`
          }),
        ),
        fill(one, `M${x} 138V182H${x - 45}Z`, `M${x} 242V182H${x + 45}Z`),
        fill(other, `M${x} 138V182H${x + 45}Z`, `M${x} 242V182H${x - 45}Z`),
        line(ink, 2.6, `M${x} 138V242M${x - 45} 182H${x + 45}`),
      ),
    ]
  },
}

/** A fox that sleeps under the moon. */
const sleepingFox: Drawing = {
  top: 134,
  draw: ([back, ink, main, second], random) => {
    const side = eitherSide(random)
    const stars = 3 + oneOf(random, 4)
    const isDreaming = random() < 0.5
    return [
      fill(
        second,
        isDreaming
          ? crescent(100 + side * 48, 162, 20)
          : circle(100 + side * 48, 162, 22),
      ),
      line(
        ink,
        4,
        repeat(stars, (index) =>
          dot(100 - side * (index * 21 - 12), 146 + random() * 34),
        ),
      ),
      fill(second, 'M0 300V278Q100 262 200 278V300Z'),
      moving(
        {
          seconds: 2.4,
          from: { widen: side },
          to: { widen: side, grow: 1.03 },
          around: [100, 286],
        },
        fill(main, 'M80 288Q44 204 108 200Q172 200 174 262Q174 288 150 288Z'),
        {
          ...fill(
            main,
            'M176 250Q188 292 132 292H72Q52 292 44 280Q74 276 96 264Q128 246 176 250Z',
          ),
          stroke: back,
          width: 4,
        },
        fill(WHITE, 'M72 290Q52 291 45 280Q62 279 76 273Q68 282 72 290Z'),
        {
          ...fill(
            main,
            'M32 214L38 182L58 200H78L98 182L104 214Q104 240 68 264Q32 240 32 214Z',
          ),
          stroke: back,
          width: 4,
        },
        fill(
          WHITE,
          'M35 222Q56 222 66 260Q38 242 35 222Z',
          'M101 222Q80 222 70 260Q98 242 101 222Z',
        ),
        fill(BLACK, circle(68, 259, 5)),
        line(BLACK, 3, 'M44 220q6 6 12 1M80 221q6 5 12 -1'),
      ),
    ]
  },
}

/** A toy train with something on its wagon. */
const toyTrain: Drawing = {
  top: 136,
  draw: ([back, ink, main, second], random) => {
    const side = eitherSide(random)
    const load = oneOf(random, 3)
    const puffs = 2 + oneOf(random, 3)
    const wheels = [
      [24, 270, 12],
      [50, 270, 12],
      [100, 266, 16],
      [136, 271, 11],
      [162, 271, 11],
    ] as const
    return [
      line(ink, 4, 'M-4 284H204'),
      { ...line(ink, 5, 'M-6 292H206'), dashes: '10 12', flat: true },
      moving(
        {
          seconds: 1.6,
          from: { widen: side, x: 0 },
          to: { widen: side, x: side * 6 },
          around: [100, 284],
        },
        ...times(puffs, (index) =>
          moving(
            {
              seconds: 1.1 + index * 0.3,
              from: { y: 2 },
              to: { x: -4, y: -4 },
            },
            fill(ink, circle(156 - index * 24, 184 - index * 9, 8 + index * 2)),
          ),
        ),
        [
          fill(second, box(14, 206, 20, 20), box(40, 206, 20, 20)),
          fill(second, circle(37, 208, 20)),
          fill(second, 'M14 226L37 188L60 226Z'),
        ][load] as Shape,
        fill(
          main,
          'M8 226H66L60 262H14Z',
          box(60, 250, 26, 6),
          box(82, 196, 40, 66),
          'M170 262h8l14 18H170Z',
          load === 0 ? box(27, 186, 20, 20) : '',
        ),
        fill(
          second,
          'M116 222H160q16 0 16 20v20H116Z',
          'M150 224V204L145 196H167L162 204V224Z',
        ),
        fill(ink, box(76, 188, 52, 9)),
        fill(back, box(91, 206, 22, 20)),
        fill(ink, wheels.map(([x, y, r]) => circle(x, y, r)).join('')),
        ...wheels.map(([x, y, r]) =>
          moving(
            { seconds: 1.6, to: { turn: side * 90 }, around: [x, y] },
            line(
              back,
              2.4,
              `M${x - r + 5} ${y}h${2 * r - 10}M${x} ${y - r + 5}v${2 * r - 10}`,
            ),
          ),
        ),
      ),
    ]
  },
}

/** A snail that carries its house. */
const snail: Drawing = {
  top: 154,
  draw: ([back, ink, main, second], random) => {
    const side = eitherSide(random)
    const isHouse = random() < 0.5
    const flowers = 1 + oneOf(random, 3)
    return [
      fill(second, 'M0 300V276Q100 266 200 276V300Z'),
      ...times(flowers, (index) => {
        const x = 100 + side * ([84, -84, -66][index] ?? 0)
        const y = 238 + random() * 14
        return moving(
          {
            seconds: 1.5 + index * 0.3,
            from: { turn: -5 },
            to: { turn: 7 },
            around: [x, 282],
          },
          line(ink, 3, `M${x} 282V${y.toFixed(1)}`),
          line(
            main,
            8,
            repeat(5, (petal) => `M${at(x, y, petal * 72, 6)}h0`),
          ),
          line(ink, 6, dot(x, y)),
        )
      }),
      moving(
        {
          seconds: 2.6,
          from: { widen: side, x: side * -9 },
          to: { widen: side * 1.05, x: side * -4 },
          around: [100, 284],
        },
        line(ink, 4, 'M154 226L148 196M164 226L172 197'),
        line(ink, 9, dot(148, 195), dot(172, 196)),
        fill(
          ink,
          'M18 284Q34 262 60 262H124Q142 262 143 238Q144 220 159 220Q176 220 176 238Q176 284 138 284Z',
        ),
        line(back, 3.4, dot(163, 236)),
        fill(main, circle(86, 214, 52)),
        ...(isHouse
          ? [
              fill(second, 'M58 176V156h16v12Z'),
              fill(back, 'M72 266V236a14 14 0 0 1 28 0V263Q88 268 72 266Z'),
              fill(back, circle(60, 208, 10), circle(112, 208, 10)),
              line(main, 2.4, 'M60 197V219M49 208H71M112 197V219M101 208H123'),
              line(main, 4, dot(94, 248)),
            ]
          : [
              line(
                second,
                8,
                'M84 214a6 6 0 0 1 12 0a12 12 0 0 1 -24 0a18 18 0 0 1 36 0a24 24 0 0 1 -48 0a30 30 0 0 1 60 0',
              ),
            ]),
      ),
    ]
  },
}

/** A bear who has a visitor on his head. */
const bear: Drawing = {
  top: 138,
  draw: ([back, ink, main, second], random) => {
    const side = eitherSide(random)
    const isButterfly = random() < 0.5
    const look = side * 5
    return [
      fill(main, circle(46, 204, 22), circle(154, 204, 22)),
      fill(second, circle(46, 204, 11), circle(154, 204, 11)),
      fill(main, 'M24 300Q20 194 100 192Q180 194 176 300Z'),
      fill(WHITE, oval(100, 268, 32, 25)),
      fill(BLACK, oval(100, 256, 12, 8)),
      line(BLACK, 3.4, 'M100 262V272M86 272q7 10 14 0q7 10 14 0'),
      moving(
        { seconds: 1.8, from: { x: look }, to: { x: -look, y: -3 } },
        fill(BLACK, circle(70, 232, 6.5), circle(130, 232, 6.5)),
      ),
      ...(isButterfly
        ? [
            ...([-1, 1] as const).map((wing) =>
              moving(
                {
                  seconds: 0.6,
                  from: { widen: 1 },
                  to: { widen: 0.5 },
                  around: [100, 178],
                },
                fill(
                  second,
                  leaf(100, 182, wing * 44, 40, 14),
                  leaf(100, 182, wing * 98, 28, 10),
                ),
              ),
            ),
            line(ink, 4, 'M100 190V170'),
            line(ink, 2, 'M100 170l-7 -10M100 170l7 -10'),
          ]
        : [
            moving(
              { seconds: 0.9, from: { y: 0 }, to: { y: -8 } },
              line(ink, 2.6, 'M94 184V193M106 184V193'),
              fill(
                second,
                `M${100 - side * 40} 160Q${100 - side * 22} 172 ${100 - side * 10} 158Q${100 + side * 4} 144 ${100 + side * 16} 154Q${100 + side * 28} 186 ${100} 187Q${100 - side * 26} 186 ${100 - side * 40} 160Z`,
              ),
              fill(
                ink,
                `M${100 + side * 16} 159l${side * 14} 5l${side * -12} 5Z`,
              ),
              line(back, 3.6, dot(100 + side * 13, 162)),
            ),
          ]),
    ]
  },
}

// ----------------------------------------------------------- adventure

/** The sun goes down over the sea. */
const seaSunset: Drawing = {
  top: 138,
  draw: ([back, ink, main, second], random) => [
    moving(
      { seconds: 5, to: { y: 26 } },
      fill(main, circle(140 - random() * 50, 176, 36)),
    ),
    ...[0, 1, 2, 3, 4].map((index) =>
      moving(
        { seconds: 1.8 + index * 0.25, to: { x: index % 2 ? 24 : -18 } },
        {
          ...fill(
            index % 2 ? second : back,
            wave(-75 + (index % 2) * 20, 208 + index * 21),
          ),
          stroke: ink,
          width: 1.4,
        },
      ),
    ),
  ],
}

/** A compass whose needle looks for north. */
const compass: Drawing = {
  top: 136,
  draw: ([back, ink, main, second], random) => {
    const start = random() * 40 - 70
    return [
      fill(main, circle(100, 212, 72)),
      fill(second, circle(100, 212, 62)),
      line(
        ink,
        2.4,
        repeat(24, (index) =>
          index % 6
            ? `M${at(100, 212, index * 15, 56)}L${at(100, 212, index * 15, 51)}`
            : '',
        ),
      ),
      line(
        ink,
        5,
        repeat(
          4,
          (index) =>
            `M${at(100, 212, index * 90, 55)}L${at(100, 212, index * 90, 45)}`,
        ),
      ),
      moving(
        {
          seconds: 2.4,
          from: { turn: start },
          to: { turn: start + 85 },
          around: [100, 212],
        },
        fill(main, 'M89 212L100 164L111 212Z'),
        fill(ink, 'M89 212L100 260L111 212Z'),
      ),
      fill(back, circle(100, 212, 5)),
    ]
  },
}

// ------------------------------------------------- myths and folk tales

/** A dragon that comes out of the ground. */
const dragon: Drawing = {
  top: 122,
  draw: ([back, ink, main, second]) => {
    const body = 'M-10 296C60 296 40 220 104 232S196 272 172 212S92 192 118 160'
    return [
      line(main, 27, body),
      { ...line(second, 17, body), dashes: '3 11', flat: true },
      moving(
        {
          seconds: 1.1,
          from: { turn: -4 },
          to: { turn: 7 },
          around: [118, 160],
        },
        fill(main, circle(118, 159, 17)),
        line(main, 5, 'M126 145l14 -14M112 144l-4 -16'),
        line(ink, 2.4, 'M133 165l20 7M132 167l17 13'),
        fill(back, circle(122, 155, 4.5)),
      ),
    ]
  },
}

/** A beanstalk that grows up to a castle in the clouds. */
const beanstalk: Drawing = {
  top: 134,
  draw: ([back, ink, main, second], random) => {
    const lean = random() * 10
    return [
      fill(
        main,
        box(82, 152, 14, 34),
        box(104, 146, 14, 40),
        box(94, 164, 14, 22),
        'M80 153L89 136L98 153Z',
        'M102 147L111 134L120 147Z',
      ),
      fill(back, box(98, 172, 6, 12)),
      line(
        second,
        9,
        `M${96 + lean} 304C150 284 50 256 92 236S132 214 106 194`,
      ),
      ...(
        [
          [118, 276, 62],
          [76, 258, -70],
          [104, 230, 58],
          [116, 208, 74],
          [84, 242, -34],
          [112, 288, -80],
        ] as const
      ).map(([x, y, angle], index) =>
        moving(
          {
            seconds: 1.8 + index * 0.2,
            from: { turn: -6 },
            to: { turn: 9 },
            around: [x, y],
          },
          fill(main, leaf(x, y, angle, 34 - index * 2, 11)),
        ),
      ),
      moving(
        { seconds: 4, from: { x: -4 }, to: { x: 6 } },
        fill(
          ink,
          circle(70, 194, 11),
          circle(86, 186, 14),
          circle(108, 188, 15),
          circle(128, 194, 11),
          box(70, 192, 58, 13),
        ),
      ),
    ]
  },
}

// -------------------------------------------------------------- humour

/** A face that can't stop laughing. */
const laughing: Drawing = {
  top: 140,
  draw: ([back, , main, second]) => [
    moving(
      {
        seconds: 1.2,
        from: { turn: -10 },
        to: { turn: 12 },
        around: [100, 214],
      },
      fill(main, circle(100, 214, 66)),
      fill(
        second,
        circle(78, 198, 7),
        circle(124, 194, 7),
        'M62 222q38 54 78 -6q-36 22 -78 6Z',
      ),
      fill(back, 'M92 240q12 -10 26 -6q-8 16 -26 6Z'),
    ),
  ],
}

/** Glasses, a big nose and a moustache. */
const disguise: Drawing = {
  top: 136,
  draw: ([, ink, main, second]) => [
    moving(
      { seconds: 0.9, to: { y: -7 } },
      line(second, 11, 'M44 160Q66 144 88 156M112 156Q134 144 156 160'),
    ),
    fill(WHITE, circle(67, 196, 27), circle(133, 196, 27)),
    moving(
      { seconds: 1.3, from: { x: -7 }, to: { x: 9 } },
      fill(BLACK, circle(67, 198, 8), circle(133, 198, 8)),
    ),
    line(
      ink,
      7,
      circle(67, 196, 27),
      circle(133, 196, 27),
      'M94 190Q100 184 106 190M40 190L22 182M160 190L178 182',
    ),
    fill(
      main,
      'M91 196Q84 230 78 236Q80 252 100 250Q120 252 122 236Q116 230 109 196Q100 190 91 196Z',
    ),
    moving(
      { seconds: 0.7, from: { turn: -3 }, to: { turn: 4 }, around: [100, 256] },
      fill(
        second,
        'M100 254Q84 240 66 252T30 262Q48 284 76 278T100 264Q104 274 124 278T170 262Q152 266 134 252T100 254Z',
      ),
    ),
  ],
}

// ------------------------------------------------- comics and cartoons

/** A burst of dots, and somebody speaks. */
const burst: Drawing = {
  top: 136,
  draw: ([, , main, second], random) => {
    const spikes = Array.from({ length: 24 }, (_, index) =>
      at(100, 216, index * 15, index % 2 ? 44 : 66 + random() * 11),
    )
    return [
      ...Array.from({ length: 9 }, (_, row) => ({
        ...line(
          second,
          4 + row * 1.5,
          repeat(11, (column) =>
            dot(column * 20 + (row % 2) * 10, 142 + row * 19),
          ),
        ),
        opacity: 0.55,
      })),
      moving(
        { seconds: 0.9, to: { turn: 14 }, around: [100, 216] },
        { ...fill(main, `M${spikes.join('L')}Z`), stroke: BLACK, width: 4 },
      ),
      {
        ...fill(
          WHITE,
          'M66 200q0 -20 34 -20t34 20t-34 20q-6 0 -11 -1l-15 13l4 -17q-12 -5 -12 -15Z',
        ),
        stroke: BLACK,
        width: 3.5,
      },
      line(BLACK, 8, dot(86, 200), dot(100, 200), dot(114, 200)),
    ]
  },
}

/** Three pictures of a very short story. */
const strip: Drawing = {
  top: 138,
  draw: ([, , main, second], random) => {
    const picture = (colour: string, ...outlines: string[]): Shape => ({
      ...fill(colour, ...outlines),
      stroke: BLACK,
      width: 4,
    })
    const look = 126 + random() * 8
    return [
      picture(WHITE, box(16, 140, 78, 66)),
      moving(
        { seconds: 0.35, to: { x: 3, y: 3 } },
        picture(main, 'M62 146L34 178H50L40 200L76 168H58L74 146Z'),
      ),
      picture(second, box(104, 140, 80, 66)),
      picture(WHITE, circle(128, 172, 15), circle(158, 172, 15)),
      moving(
        { seconds: 1, to: { x: 14 } },
        line(BLACK, 11, dot(look - 4, 174), dot(look + 26, 174)),
      ),
      line(BLACK, 4, 'M130 196Q143 188 158 197'),
      picture(main, box(16, 216, 168, 70)),
      picture(
        WHITE,
        'M34 246q0 -18 40 -18t40 18t-40 18q-6 0 -10 -1l-14 12l3 -16q-19 -4 -19 -13Z',
      ),
      moving(
        { seconds: 0.8, from: { opacity: 0.25 }, to: { opacity: 1 } },
        line(BLACK, 8, dot(56, 246), dot(74, 246), dot(92, 246)),
      ),
      picture(second, circle(148, 262, 17)),
      line(BLACK, 5, dot(143, 258), dot(155, 258)),
      line(BLACK, 3, 'M140 268q9 8 17 -1'),
    ]
  },
}

// --------------------------------------------------------------- drama

/** One person alone on a big stage. */
const spotlight: Drawing = {
  top: 128,
  draw: ([, ink, dark, light], random) => {
    const isInDress = random() < 0.5
    const hasHat = random() < 0.4
    const side = eitherSide(random)
    const x = 100 + side * random() * 14
    return [
      moving(
        {
          seconds: 3,
          from: { turn: side * -5 },
          to: { turn: side * 8 },
          around: [100, 130],
        },
        fill(light, 'M100 130L44 320H156Z'),
      ),
      fill(
        dark,
        repeat(5, (index) => {
          const [x, foot] = [index * 11, index * 7]
          return `M${x} 0Q${x + 15} 170 ${foot - 6} 300H${foot - 1}Q${x + 22} 170 ${x + 6} 0ZM${200 - x} 0Q${185 - x} 170 ${206 - foot} 300H${201 - foot}Q${178 - x} 170 ${194 - x} 0Z`
        }),
      ),
      fill(ink, oval(100, 288, 66, 13)),
      fill(
        dark,
        circle(x, 241, 7),
        isInDress
          ? `M${x} 248q6 0 6 14q8 8 12 24h-36q4 -16 12 -24q0 -14 6 -14Z`
          : `M${x - 9} 286q0 -38 9 -38t9 38Z`,
        hasHat ? box(x - 12, 234, 24, 3) + box(x - 6, 226, 12, 10) : '',
      ),
    ]
  },
}

/** The two masks of the theatre. */
const masks: Drawing = {
  top: 154,
  draw: ([back, ink, , light], random) => {
    const paper = 3 + oneOf(random, 6)
    const isSwapped = random() < 0.5 && !isLight(back)
    const [happy, sad] = isSwapped ? [ink, light] : [light, ink]
    const face = (x: number) =>
      `M${x - 38} 166Q${x} 154 ${x + 38} 166V208Q${x + 36} 252 ${x} 262Q${x - 36} 252 ${x - 38} 208Z`
    return [
      // Paper that falls after the last scene.
      moving(
        { seconds: 1.8, from: { y: -2 }, to: { x: 3, y: 9 } },
        fill(
          light,
          repeat(paper, (index) =>
            oval(
              14 + ((index * 67) % 172),
              268 + random() * 16,
              4,
              2.4,
              random() * 180,
            ),
          ),
        ),
      ),
      moving(
        {
          seconds: 2.4,
          from: { turn: 8 },
          to: { turn: 15 },
          around: [136, 214],
        },
        fill(sad, face(136)),
        line(back, 5, 'M112 194Q121 184 130 196M142 196Q151 184 160 194'),
        line(back, 6, 'M118 238Q136 218 154 238'),
      ),
      moving(
        {
          seconds: 2,
          from: { turn: -10 },
          to: { turn: -4 },
          around: [66, 206],
        },
        { ...fill(happy, face(66)), stroke: back, width: 4 },
        line(back, 5, 'M42 190Q51 202 60 190M72 190Q81 202 90 190'),
        fill(back, 'M42 218Q66 230 90 218Q84 246 66 246T42 218Z'),
      ),
    ]
  },
}

/** A puppet that dances on its strings. */
const puppet: Drawing = {
  top: 134,
  draw: ([back, ink, main, light], random) => {
    const side = eitherSide(random)
    const isInDress = random() < 0.5
    const hat = oneOf(random, 3)
    // The face is always the lighter colour, with the darker one around it.
    const [face, lines] = isLight(back) ? [back, ink] : [ink, back]
    // How long the string is when the arm has turned this far.
    const reach = (sign: number, degrees: number) => {
      const turn = (degrees * Math.PI) / 180
      const down = 66 + sign * 32 * Math.sin(turn) - 10 * Math.cos(turn)
      return Math.round((down / 56) * 100) / 100
    }
    const arm = (sign: number) => {
      const [from, to] = [side * -14, side * 14]
      return [
        moving(
          {
            seconds: 1.3,
            from: { grow: reach(sign, from) },
            to: { grow: reach(sign, to) },
            around: [100 + sign * 46, 146],
          },
          line(ink, 1.4, `M${100 + sign * 46} 146V202`),
        ),
        moving(
          {
            seconds: 1.3,
            from: { turn: from },
            to: { turn: to },
            around: [100 + sign * 14, 212],
          },
          line(
            ink,
            6,
            `M${100 + sign * 14} 212L${100 + sign * 32} 222L${100 + sign * 46} 202`,
          ),
          fill(light, circle(100 + sign * 46, 201, 5.5)),
        ),
      ]
    }
    const leg = (sign: number) =>
      moving(
        {
          seconds: 1.3,
          from: { turn: sign * side * 10 },
          to: { turn: sign * side * -12 },
          around: [100 + sign * 8, 246],
        },
        line(
          ink,
          6,
          `M${100 + sign * 8} 246L${100 + sign * 16} 266L${100 + sign * 12} 284`,
        ),
        line(light, 7, `M${100 + sign * 12} 286h${sign * 9}`),
      )
    return [
      fill(main, oval(100, 292, 62, 7)),
      moving(
        {
          seconds: 1.3,
          from: { turn: side * -1.5 },
          to: { turn: side * 1.5 },
          around: [100, 142],
        },
        line(ink, 7, 'M48 144H152M100 140V152'),
      ),
      line(ink, 1.4, 'M100 150V176'),
      ...arm(-1),
      ...arm(1),
      leg(-1),
      leg(1),
      fill(
        light,
        isInDress
          ? 'M88 206H112L130 254Q100 264 70 254Z'
          : 'M84 206H116L112 230L116 252H84L88 230Z',
      ),
      line(
        back,
        5,
        isInDress
          ? 'M100 216v0M100 230v0M100 244v0'
          : 'M94 216L106 228M106 216L94 228',
      ),
      { ...fill(face, circle(100, 190, 14.5)), stroke: ink, width: 2 },
      fill(light, 'M84 202L100 207L116 202L112 212L100 207L88 212Z'),
      line(lines, 3.6, dot(94, 189), dot(106, 189)),
      line(lines, 2, 'M94 197q6 5 12 0'),
      fill(
        light,
        [
          `M85 182L${100 + side * 6} 158L115 182Q100 176 85 182Z`,
          'M84 184L82 164L92 172L100 162L108 172L118 164L116 184Q100 176 84 184Z',
          'M84 184Q84 172 100 172T116 184Q100 178 84 184Z',
        ][hat] ?? '',
      ),
    ]
  },
}

/** A crown on its cushion. */
const crown: Drawing = {
  top: 140,
  draw: ([back, ink, , light], random) => {
    const points = 3 + oneOf(random, 3)
    const jewel = oneOf(random, 3)
    const tilt = random() * 12 - 6
    const tip = (index: number) => {
      const place = (index / (points - 1)) * 2 - 1
      return [100 + place * 58, 162 + Math.abs(place) * 16 - 8] as const
    }
    const teeth = times(points, (index) => {
      const [x, y] = tip(index)
      const next = 100 + (((index + 0.5) / (points - 1)) * 2 - 1) * 46
      return `L${x.toFixed(1)} ${y.toFixed(1)}${index < points - 1 ? `L${next.toFixed(1)} 206` : ''}`
    }).join('')
    return [
      fill(
        ink,
        'M30 250Q26 236 42 238Q100 246 158 238Q174 236 170 250Q166 264 172 280Q174 292 158 289Q100 280 42 289Q26 292 28 280Q34 264 30 250Z',
      ),
      line(light, 3, 'M44 246Q100 254 156 246'),
      line(light, 7, dot(28, 238), dot(172, 238), dot(26, 290), dot(174, 290)),
      moving(
        {
          seconds: 2.8,
          from: { turn: tilt },
          to: { turn: tilt > 0 ? tilt - 6 : tilt + 6, y: -3 },
          around: [100, 242],
        },
        fill(light, `M56 242${teeth}L144 242Q100 252 56 242Z`),
        line(
          ink,
          10,
          repeat(points, (index) => dot(tip(index)[0], tip(index)[1] - 3)),
        ),
        line(back, 2.4, 'M55 222Q100 230 145 222'),
        [
          line(back, 7, dot(76, 236), dot(100, 238), dot(124, 236)),
          fill(
            back,
            'M100 230l7 7l-7 7l-7 -7Z',
            'M74 229l6 6l-6 6l-6 -6Z',
            'M126 229l6 6l-6 6l-6 -6Z',
          ),
          line(
            back,
            5,
            repeat(5, (index) =>
              dot(72 + index * 14, 235 + (index % 4 ? 2 : 0)),
            ),
          ),
        ][jewel] as Shape,
      ),
    ]
  },
}

/** A letter, and the dagger that holds it. */
const dagger: Drawing = {
  top: 134,
  draw: ([back, ink, main, light], random) => {
    const side = eitherSide(random)
    const lines = 2 + oneOf(random, 2)
    const isSealed = random() < 0.5
    const lean = side * (6 + random() * 10)
    return [
      fill(main, 'M0 300V262H200V300Z'),
      moving(
        {
          seconds: 4,
          from: { turn: side * -7 },
          to: { turn: side * -5 },
          around: [100, 250],
        },
        fill(ink, box(34, 212, 132, 74)),
        line(
          back,
          2.6,
          repeat(
            lines,
            (index) =>
              `M46 ${226 + index * 13}h${index === lines - 1 ? 34 : 42}`,
          ),
          repeat(
            lines + 1,
            (index) => `M118 ${226 + index * 13}h${36 - (index % 2) * 10}`,
          ),
        ),
        isSealed
          ? fill(light, circle(60, 272, 9))
          : line(back, 2.6, 'M46 272q5 -9 9 0t9 0t9 0'),
      ),
      moving(
        {
          seconds: 0.5,
          from: { turn: lean },
          to: { turn: lean + 3 },
          around: [100, 256],
        },
        {
          ...fill(light, 'M91 192H109L107 236L100 258L93 236Z'),
          stroke: back,
          width: 3,
        },
        line(back, 2, 'M100 200V240'),
        fill(
          light,
          box(74, 186, 52, 8),
          circle(74, 190, 6),
          circle(126, 190, 6),
          circle(100, 146, 8),
        ),
        fill(ink, 'M94 152H106L108 186H92Z'),
        line(back, 2.4, 'M94 162L106 158M93 171L107 167M93 180L107 176'),
      ),
    ]
  },
}

/** A balcony at night, and a ladder. */
const balcony: Drawing = {
  top: 132,
  draw: ([back, ink, main, light], random) => {
    const side = eitherSide(random)
    const across = (x: number) => 100 + side * (x - 100)
    const isWaiting = random() < 0.6
    const turn = side === 1 ? 1 : 0 // which way the arch goes
    const shade = isLight(back) ? ink : back
    const stars = 3 + oneOf(random, 4)
    return [
      line(
        ink,
        3,
        repeat(stars, (index) =>
          dot(across(138 + random() * 52), 140 + index * 11),
        ),
      ),
      fill(
        main,
        `M${across(20)} 300V182a50 50 0 0 ${turn} ${side * 100} 0V300Z`,
      ),
      fill(
        light,
        `M${across(36)} 240V182a34 34 0 0 ${turn} ${side * 68} 0V240Z`,
      ),
      moving(
        { seconds: 2.4, from: { x: side * -4 }, to: { x: side * 6 } },
        isWaiting
          ? fill(
              shade,
              circle(across(74), 184, 10),
              circle(across(68), 176, 6),
              `M${across(58)} 240Q${across(60)} 196 ${across(74)} 196T${across(90)} 240Z`,
            )
          : fill(
              shade,
              `M${across(36)} 150V240h${side * 12}Q${across(58)} 196 ${across(52)} 150Z`,
            ),
      ),
      line(back, 3, isWaiting ? '' : `M${across(70)} 148V240`),
      line(
        ink,
        4,
        `M${across(146)} 216L${across(166)} 304M${across(166)} 212L${across(186)} 304`,
        repeat(5, (index) => {
          const y = 226 + index * 16
          const x = 148 + index * 3.7
          return `M${across(x).toFixed(1)} ${y}h${side * 21}`
        }),
      ),
      fill(
        ink,
        box(across(82) - 70, 226, 140, 8),
        box(across(82) - 74, 268, 148, 10),
        repeat(8, (index) => {
          const x = across(82) - 60 + index * 17.2
          return leaf(x, 270, 0, 38, 6) + box(x - 2, 232, 4, 38)
        }),
        `M${across(82) - 60} 278h24l-8 18h-8Z`,
        `M${across(82) + 36} 278h24l-8 18h-8Z`,
      ),
    ]
  },
}

/** The lights along the edge of the stage. */
const footlights: Drawing = {
  top: 144,
  draw: ([back, ink, main, light], random) => {
    const waiting = oneOf(random, 3)
    const dark = oneOf(random, 5)
    const side = eitherSide(random)
    return [
      ...times(5, (index) => ({ index, x: 20 + index * 40 })).map(
        ({ index, x }) =>
          moving(
            {
              seconds: 1.6 + ((index * 3) % 5) * 0.3,
              from: { opacity: index === dark ? 0.12 : 0.42 },
              to: { opacity: index === dark ? 0.42 : 0.18 },
            },
            fill(
              light,
              `M${x - 9} 272L${x - 32} 150Q${x} 138 ${x + 32} 150L${x + 9} 272Z`,
            ),
          ),
      ),
      [
        // a hat and a stick
        fill(
          ink,
          'M76 252Q80 240 76 206Q100 200 124 206Q120 240 124 252Z',
          oval(100, 252, 40, 8),
          polygon([
            [100 + side * 50, 196],
            [100 + side * 56, 196],
            [100 + side * 70, 260],
            [100 + side * 64, 260],
          ]),
        ),
        // a chair
        line(
          ink,
          6,
          'M80 226V176q0 -8 8 -8h24q8 0 8 8V226M93 168V226M107 168V226M76 230H124M76 234H124M80 236V264M120 236V264',
        ),
        // flowers for somebody
        fill(
          ink,
          'M84 212H116L110 260H90Z',
          repeat(5, (index) => leaf(100, 216, (index - 2) * 26, 46, 8)),
          repeat(3, (index) =>
            circle(100 + (index - 1) * 26, 172 + Math.abs(index - 1) * 8, 10),
          ),
        ),
      ][waiting] as Shape,
      fill(main, box(0, 276, 200, 24)),
      line(back, 2, 'M0 288H200M40 276V288M120 276V288M80 288V300M160 288V300'),
      fill(
        ink,
        repeat(5, (index) => `M${4 + index * 40} 280a16 16 0 0 1 32 0Z`),
      ),
      line(
        back,
        2,
        repeat(
          5,
          (index) =>
            `M${20 + index * 40} 278v-12M${15 + index * 40} 278l-4 -9M${25 + index * 40} 278l4 -9`,
        ),
      ),
    ]
  },
}

// -------------------------------------------------------------- poetry

/** A thin branch that drops its leaves. */
const branch: Drawing = {
  top: 124,
  draw: ([, , main, second], random) => [
    line(
      main,
      1.6,
      `M150 304Q${120 - random() * 40} 220 ${108 + random() * 30} 130`,
    ),
    ...Array.from({ length: 9 }, (_, index) => {
      const [x, y, angle] = [
        30 + random() * 140,
        148 + index * 15,
        random() * 180,
      ]
      return moving(
        {
          seconds: 2 + (index % 4) * 0.5,
          to: { x: index % 2 ? 9 : -7, y: 5 + (index % 3) * 4 },
        },
        fill(index % 4 ? main : second, leaf(x, y, angle, 30, 10)),
      )
    }),
  ],
}

/** A feather that writes. */
const quill: Drawing = {
  top: 134,
  draw: ([back, , main, second], random) => {
    const words = 116 + random() * 50
    const curls = Math.round((words - 40) / 9)
    const drops = oneOf(random, 4)
    const lean = random() * 8 - 5
    return [
      line(second, 2.6, `M16 286q5 -13 9 0${'t9 0'.repeat(curls)}`),
      line(
        main,
        6,
        repeat(drops, (index) =>
          dot(37 + curls * 9 + index * 13, 284 - (index % 2) * 9),
        ),
      ),
      moving(
        {
          seconds: 1.5,
          from: { turn: lean },
          to: { turn: lean + 7, x: 5 },
          around: [64, 284],
        },
        fill(main, leaf(76, 262, 31, 142, 27)),
        line(
          back,
          2.2,
          'M100 222L82 216M112 202L92 194M126 180L144 190M110 206L130 214M134 166L152 168',
        ),
        line(second, 2.8, 'M62 285L144 148'),
      ),
    ]
  },
}

/** A swallow low over the water. */
const swallow: Drawing = {
  top: 134,
  draw: ([, , main, second], random) => {
    const side = eitherSide(random)
    const others = oneOf(random, 3)
    const sun = 100 + side * (30 + random() * 36)
    return [
      fill(second, `M${(sun - 24).toFixed(1)} 270a24 24 0 0 1 48 0Z`),
      ...times(3, (index) =>
        moving(
          {
            seconds: 2.6 + index * 0.5,
            from: { x: index % 2 ? 8 : -6 },
            to: { x: index % 2 ? -10 : 10 },
          },
          line(
            index === 1 ? second : main,
            3,
            `M${14 + index * 20 + oneOf(random, 20)} ${272 + index * 9}h${120 - index * 34}M${168 - index * 14} ${272 + index * 9}h${14 + index * 6}`,
          ),
        ),
      ),
      line(
        main,
        2.6,
        repeat(others, (index) =>
          farBird(100 - side * (60 + index * 13) - 9, 224 + index * 13),
        ),
      ),
      moving(
        {
          seconds: 2.8,
          from: { widen: side, y: 4 },
          to: { widen: side, x: side * 8, y: -5, turn: side * 3 },
          around: [100, 200],
        },
        // Where two parts lie on each other, the back shines through.
        fill(
          main,
          'M142 186Q112 150 50 142Q92 166 104 200Z',
          'M138 190Q140 230 104 260Q112 224 102 202Z',
          'M172 178Q152 166 132 180Q104 196 74 210Q112 216 144 200Q160 192 172 178Z',
          'M92 200L28 204L78 212L38 236L98 212Z',
        ),
        fill(second, 'M170 179Q156 178 150 192Q162 188 170 179Z'),
      ),
    ]
  },
}

/** The moon over the reeds. */
const reeds: Drawing = {
  top: 138,
  draw: ([, , main, second], random) => {
    const side = eitherSide(random)
    const count = 4 + oneOf(random, 3)
    const moonX = 100 + side * 42
    const isFull = random() < 0.6
    return [
      fill(second, isFull ? circle(moonX, 174, 32) : crescent(moonX, 174, 32)),
      moving(
        {
          seconds: 2.6,
          from: { widen: 1 },
          to: { widen: 0.72 },
          around: [moonX, 270],
        },
        line(
          second,
          4,
          `M${moonX - 30} 258h60M${moonX - 22} 268h44M${moonX - 26} 278h52M${moonX - 12} 288h24`,
        ),
      ),
      ...times(count, (index) => {
        const foot = 100 - side * (78 - index * 13)
        const top = 156 + random() * 46
        const tip = foot + side * (index * 5 - 4)
        return moving(
          {
            seconds: 2 + (index % 3) * 0.4,
            from: { turn: -1.5 },
            to: { turn: side * 4 },
            around: [foot, 304],
          },
          line(
            main,
            2.6,
            `M${foot} 304Q${foot} 240 ${tip} ${top.toFixed(1)}v-12`,
          ),
          line(main, 9, `M${tip} ${(top + 6).toFixed(1)}v20`),
          fill(
            main,
            leaf(foot, 304, side * (index * 12 - 22), 92 - index * 5, 5),
          ),
        )
      }),
    ]
  },
}

/** A dandelion that sends its seeds away. */
const dandelion: Drawing = {
  top: 134,
  draw: ([, , main, second], random) => {
    const side = eitherSide(random)
    const gone = 3 + oneOf(random, 4)
    const [x, y] = [100 - side * 30, 198]
    const seed = (
      fromX: number,
      fromY: number,
      angle: number,
      length: number,
    ) => {
      const [x, y] = at(fromX, fromY, angle, length).split(' ').map(Number) as [
        number,
        number,
      ]
      return `M${at(fromX, fromY, angle, 9)}L${at(x, y, angle, 10)}M${at(x, y, angle - 42, 10)}L${x} ${y}L${at(x, y, angle + 42, 10)}`
    }
    return [
      line(main, 4, `M${x} 206Q${x - side * 4} 256 ${x + side * 14} 304`),
      fill(
        main,
        leaf(x + side * 12, 300, side * 58, 62, 12),
        leaf(x + side * 10, 300, side * -46, 48, 10),
      ),
      moving(
        { seconds: 3, from: { turn: -3 }, to: { turn: 4 }, around: [x, 260] },
        line(
          main,
          2,
          repeat(20 - gone, (index) =>
            seed(x, y, side * (90 + (gone - 1) * 9 + 9 + index * 18), 42),
          ),
        ),
        fill(second, circle(x, y, 9)),
      ),
      ...times(gone, (index) =>
        moving(
          {
            seconds: 2.2 + (index % 3) * 0.5,
            from: { x: 0, y: 3 },
            to: { x: side * (4 + (index % 3) * 3), y: -9 },
          },
          line(
            index % 2 ? main : second,
            2.4,
            seed(
              x + side * (62 + (index % 2) * 20),
              176 + index * 17 + random() * 8,
              side * (20 + random() * 50),
              24,
            ),
          ),
        ),
      ),
    ]
  },
}

/** A boat folded from a page. */
const paperBoat: Drawing = {
  top: 140,
  draw: ([back, , main, second], random) => {
    const side = eitherSide(random)
    const rings = 3 + oneOf(random, 2)
    const hasMoon = random() < 0.5
    return [
      fill(
        second,
        hasMoon
          ? crescent(100 + side * 62, 164, 17)
          : circle(100 + side * 62, 164, 18),
      ),
      ...times(rings, (index) =>
        moving(
          {
            seconds: 2.6,
            from: { grow: 1, opacity: 1 - index * 0.2 },
            to: { grow: 1.06, opacity: 0.8 - index * 0.2 },
            around: [100, 252],
            delay: index * 0.3,
          },
          line(main, 3, oval(100, 252, 46 + index * 20, 10 + index * 9)),
        ),
      ),
      moving(
        {
          seconds: 2.2,
          from: { turn: side * -3 },
          to: { turn: side * 4, y: -3 },
          around: [100, 250],
        },
        fill(
          main,
          'M66 226L100 168L134 226Z',
          'M36 208L68 222H132L164 208L138 254H62Z',
        ),
        line(back, 2.4, 'M36 208L68 224L100 254L132 224L164 208M100 168V254'),
      ),
    ]
  },
}

/** A flower in a vase that loses its petals. */
const vase: Drawing = {
  top: 136,
  draw: ([back, , main, second], random) => {
    const side = eitherSide(random)
    const petals = 6 + oneOf(random, 3)
    const fallen = 2 + oneOf(random, 3)
    const isRound = random() < 0.5
    const x = 100 - side * 22
    const [flowerX, flowerY] = [100 + side * 18, 172]
    return [
      line(main, 3, 'M14 286H186'),
      line(main, 3.6, `M${x} 236Q${x + side * 4} 190 ${flowerX} ${flowerY}`),
      fill(main, leaf(x + side * 4, 216, side * -52, 38, 9)),
      fill(
        main,
        isRound
          ? `M${x - 10} 226H${x + 10}V236Q${x + 32} 244 ${x + 32} 264Q${x + 30} 284 ${x + 14} 286H${x - 14}Q${x - 30} 284 ${x - 32} 264Q${x - 32} 244 ${x - 10} 236Z`
          : `M${x - 20} 222H${x + 20}L${x + 13} 236Q${x + 26} 262 ${x + 18} 286H${x - 18}Q${x - 26} 262 ${x - 13} 236Z`,
      ),
      line(
        back,
        2.6,
        isRound
          ? `M${x - 30} 258H${x + 30}M${x - 31} 266H${x + 31}`
          : `M${x - 21} 256H${x + 21}M${x - 22} 268H${x + 22}`,
      ),
      moving(
        {
          seconds: 2.8,
          from: { turn: side * -4 },
          to: { turn: side * 7 },
          around: [flowerX, flowerY],
        },
        fill(
          second,
          repeat(petals, (index) =>
            leaf(flowerX, flowerY, (index * 360) / petals + 12, 36, 11),
          ),
        ),
        fill(main, circle(flowerX, flowerY, 9)),
      ),
      moving(
        { seconds: 2.4, from: { y: 0 }, to: { x: side * 6, y: 10 } },
        fill(
          second,
          leaf(100 + side * 48, 212 + random() * 20, side * 40, 24, 8),
        ),
      ),
      fill(
        second,
        repeat(fallen, (index) =>
          leaf(
            100 + side * (32 + index * 14),
            283,
            side * (90 - index * 8),
            18,
            5,
          ),
        ),
      ),
    ]
  },
}

/** Hills behind hills, and the sun between them. */
const farHills: Drawing = {
  top: 140,
  draw: ([, , main, second], random) => {
    const sun = 60 + random() * 80
    const birds = oneOf(random, 4)
    const side = eitherSide(random)
    const ridge = (y: number, height: number, middle: number) =>
      `M-20 310V${y}Q${middle * 0.5} ${y - height} ${middle} ${y}T220 ${y - 8}V310Z`
    return [
      moving(
        { seconds: 5, from: { y: 0 }, to: { y: 16 } },
        fill(second, circle(sun, 170, 27)),
      ),
      line(
        main,
        2.4,
        repeat(birds, (index) =>
          farBird(
            100 + side * (58 - index * 16) - 9,
            150 + ((index * 11) % 17),
          ),
        ),
      ),
      ...[0.3, 0.45, 0.65, 1].map((opacity, index) =>
        moving(
          {
            seconds: 4 + index,
            from: { x: index % 2 ? 6 : -6 },
            to: { x: index % 2 ? -8 : 8 },
          },
          {
            ...fill(
              main,
              ridge(
                204 + index * 24,
                26 + random() * 40 - index * 6,
                60 + random() * 80,
              ),
            ),
            opacity,
          },
        ),
      ),
    ]
  },
}

// ------------------------------------------------------------- the styles

const colours = (...sets: Colours[]) => sets

export const STORIES = {
  'novels-and-stories': {
    font: 'bodoni',
    size: 14,
    colours: colours(
      ['#10243d', '#fff4dd', '#ffc94d', '#1d3c5f'],
      ['#c23f28', '#fff6ea', '#ffe08a', '#9b2b18'],
      ['#f3e9ff', '#2b1450', '#ff7a45', '#cdb8ec'],
      ['#0d4a45', '#f0fbf5', '#ffd166', '#17685f'],
      ['#e6ae3a', '#2a1710', '#b32c1c', '#f3ca6c'],
      ['#c3e0e3', '#12323f', '#d9472c', '#98c6cd'],
      ['#5a1f45', '#ffeef2', '#ff9f6b', '#7b3362'],
      ['#f5ead4', '#2c2320', '#2b7a68', '#dfcba6'],
    ),
    drawings: NOVELS,
    shuffle: 3110609,
  },
  'short-stories': {
    font: 'playfair',
    size: 14,
    colours: colours(
      ['#143d59', '#fdf4e0', '#f4b41a', '#e4572e'],
      ['#ffe3d3', '#3a1424', '#c8385a', '#3b7c8c'],
      ['#2e1f47', '#fbeefe', '#ff9e6d', '#8a63d2'],
      ['#f6d15c', '#2a2140', '#c43d5e', '#3f6fae'],
    ),
    drawings: [fan, campfire],
  },
  classics: {
    font: 'dmSerif',
    size: 14,
    colours: colours(
      ['#0e2f44', '#f7f3e3', '#f2b134', '#2d6e8e'],
      ['#ece6fb', '#2a1a4a', '#7a4fd0', '#f27a54'],
      ['#174d3c', '#f6f4e4', '#f29e4c', '#2f8a68'],
      ['#f6e3c5', '#3b1d14', '#b8432f', '#d99a3d'],
    ),
    drawings: [rays, laurel],
  },
  romance: {
    font: 'playfair',
    size: 13.5,
    colours: colours(
      ['#f7c9c4', '#5b1230', '#d8345f', '#ff8f7d'],
      ['#5b1230', '#ffe3dc', '#e8536f', '#ffb199'],
      ['#ffe9e2', '#7d1735', '#f0708a', '#c22d57'],
      ['#e8dcf5', '#3f1a52', '#a2549f', '#f0879b'],
    ),
    drawings: [meeting, tulips],
  },
  'mystery-and-crime': {
    font: 'oswald',
    size: 13.5,
    capitals: true,
    colours: colours(
      ['#f2c230', '#141414', '#141414', '#fff4c9'],
      ['#14202b', '#ffffff', '#ff4b2e', '#f4e9d0'],
      ['#c4301c', '#fff3e3', '#1c0f0d', '#ffd2a8'],
      ['#dfe7e2', '#12211d', '#0f6b57', '#e0912f'],
    ),
    drawings: [keyhole, fingerprint],
  },
  'horror-and-gothic': {
    font: 'grenze',
    size: 18,
    colours: colours(
      ['#160f1f', '#f1e7dc', '#e9e2cf', '#4b1d3f'],
      ['#3a0d14', '#ffe9d6', '#ff5b3a', '#14060a'],
      ['#1b2a2c', '#e8f3ea', '#c8e0cf', '#0a1213'],
      ['#2c1a4d', '#f3e8ff', '#f2b33d', '#150a29'],
    ),
    drawings: [moonlight, hauntedHouse],
  },
  'science-fiction-and-fantasy': {
    font: 'michroma',
    size: 10,
    colours: colours(
      ['#123cff', '#ffffff', '#ff6a3d', '#9ec1ff'],
      ['#0c0f2e', '#dfe6ff', '#ff4fa0', '#5ce1e6'],
      ['#c93a1b', '#fff6ea', '#1b1147', '#ffc56b'],
      ['#d5f5ee', '#0b2a3a', '#7a3cf0', '#12a594'],
    ),
    drawings: [orbits, rocket],
  },
  children: {
    font: 'baloo',
    size: 13.4,
    colours: colours(
      ['#0f7f79', '#ffffff', '#ffd23f', '#ff6b6b'],
      ['#ffd23f', '#22325c', '#ef476f', '#118ab2'],
      ['#c9402f', '#ffffff', '#ffe066', '#247ba0'],
      ['#3c6df0', '#ffffff', '#ffcf33', '#ff8fab'],
      ['#5a3ea6', '#ffffff', '#ffcf4a', '#ff8c7a'],
      ['#bfe8f5', '#17335c', '#ff6f43', '#2e9e78'],
      ['#2c7a3d', '#ffffff', '#ffd84a', '#ff9b73'],
      ['#ffc2cf', '#4b1238', '#e0344f', '#2f7fc4'],
    ),
    drawings: [hills, balloon, boat, kite, sleepingFox, toyTrain, snail, bear],
    shuffle: 2256688,
  },
  adventure: {
    font: 'alfa',
    size: 14.5,
    colours: colours(
      ['#0f4c75', '#fff7e8', '#ffb03a', '#1b75a9'],
      ['#f3a712', '#23180a', '#d5421e', '#0b5563'],
      ['#0a6b62', '#ffffff', '#ffcb47', '#0b4a48'],
      ['#f7e6c4', '#3a1a10', '#d8572a', '#7fb0a5'],
    ),
    drawings: [seaSunset, compass],
  },
  'myths-and-folk-tales': {
    font: 'almendra',
    size: 15,
    colours: colours(
      ['#14532d', '#f6f4d9', '#e9b949', '#0b3a1f'],
      ['#c23d18', '#fff4e2', '#17324d', '#8f2a0d'],
      ['#33205c', '#fbeedd', '#f08a5d', '#1f1240'],
      ['#cfe8df', '#12332f', '#c8553d', '#4f9d8a'],
    ),
    drawings: [dragon, beanstalk],
  },
  humour: {
    font: 'baloo',
    size: 14,
    colours: colours(
      ['#ff7bac', '#3a0d2a', '#ffe14d', '#3a0d2a'],
      ['#5b3df5', '#ffffff', '#ffd84a', '#1a0f52'],
      ['#0f7f55', '#ffffff', '#ffe14d', '#0c3b2a'],
      ['#ffd9a0', '#46210c', '#f26a3d', '#46210c'],
    ),
    drawings: [laughing, disguise],
  },
  'comics-and-cartoons': {
    font: 'bangers',
    size: 15.5,
    colours: colours(
      ['#ffdd1f', '#14120a', '#e8262a', '#1c8fe0'],
      ['#146fb5', '#ffffff', '#ffdd1f', '#e8262a'],
      ['#d41f23', '#ffffff', '#ffdd1f', '#1c8fe0'],
      ['#ff9ec4', '#14120a', '#25c3b8', '#ffdd1f'],
    ),
    drawings: [burst, strip],
  },
  drama: {
    font: 'limelight',
    size: 13.5,
    centred: true,
    colours: colours(
      ['#a4161a', '#fff1dc', '#6d0c12', '#ffd98a'],
      ['#1d1b4b', '#ffffff', '#10103a', '#f7b8c9'],
      ['#14532d', '#fdf6df', '#0c3a1e', '#f4c95d'],
      ['#5c2356', '#fff0f6', '#3d1239', '#f6c667'],
      ['#f2dfb8', '#42101a', '#dcc08c', '#b3202c'],
      ['#f3b9b4', '#4a0f22', '#e49d99', '#fff3e2'],
      ['#1c1a1f', '#fbf3e4', '#35303a', '#e8484c'],
      ['#0b5563', '#f1fbf6', '#07404b', '#ffab8a'],
    ),
    drawings: [spotlight, masks, puppet, crown, dagger, balcony, footlights],
    shuffle: 3473882,
  },
  poetry: {
    font: 'cormorant',
    size: 16,
    colours: colours(
      ['#eef3e2', '#1f3b2b', '#3f7f57', '#e39b3b'],
      ['#f3dfe6', '#49203b', '#a4456f', '#e58f65'],
      ['#dcecf5', '#15354a', '#2f7ea6', '#f0a03c'],
      ['#2f2a4d', '#f6efff', '#b9a3f0', '#f3b86b'],
      ['#1d4a47', '#ecfaf3', '#8fd3b6', '#f4c56e'],
      ['#f6dfba', '#4a2612', '#b4582a', '#3f7f74'],
      ['#5c2236', '#ffeef0', '#f2a0ae', '#f4c95d'],
      ['#dcd8f2', '#2a2150', '#6a4fb8', '#e0705a'],
    ),
    drawings: [
      branch,
      quill,
      swallow,
      reeds,
      dandelion,
      paperBoat,
      vase,
      farHills,
    ],
    shuffle: 704034,
  },
} satisfies Record<string, Style>
