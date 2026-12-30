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

// Black lines and white bubbles, as in printed comics.
const BLACK = '#14120a'
const WHITE = '#fffdf6'

const wave = (x: number, y: number) =>
  `M${x} ${y}q15 -15 30 0${'t30 0'.repeat(10)}V310H${x}Z`

// ------------------------------------------------- novels and stories

/** A house at night. Some windows light up. */
const windows: Drawing = {
  top: 132,
  draw: ([, , light, dark], random) => {
    const lit = [Math.floor(random() * 4) + 1, Math.floor(random() * 5)]
    const pane = (index: number) =>
      box(20 + (index % 6) * 28, 132 + Math.floor(index / 6) * 28, 19, 20)
    const awake = [5, 12, 19, 26, 33].map((index) => pane(index))
    return [
      fill(dark, repeat(36, pane)),
      fill(light, pane((lit[0] ?? 1) + (lit[1] ?? 0) * 6)),
      ...awake.map((outline, index) =>
        moving(
          {
            seconds: 1.7,
            from: { opacity: 0 },
            to: { opacity: 1 },
            delay: index * 0.6,
          },
          fill(light, outline),
        ),
      ),
    ]
  },
}

/** A chair, a lamp and a book. */
const readingLamp: Drawing = {
  top: 142,
  draw: ([back, ink, light, dark]) => [
    fill(dark, box(0, 274, 200, 26)),
    moving(
      { seconds: 2.6, from: { opacity: 0.42 }, to: { opacity: 0.16 } },
      fill(light, 'M128 174H176L196 274H70Z'),
    ),
    line(ink, 3, 'M152 172V274M138 274H166'),
    fill(light, 'M136 144H168L180 176H124Z'),
    fill(
      dark,
      'M34 262V204q0 -18 18 -18h24q18 0 18 18V262Z',
      box(30, 262, 6, 12),
      box(92, 262, 6, 12),
    ),
    fill(ink, 'M44 238h40v24H44Z', 'M54 224l12 5l12 -5v12l-12 5l-12 -5Z'),
    fill(
      dark,
      'M22 266V234q0 -10 10 -10t10 10V266Z',
      'M86 266V234q0 -10 10 -10t10 10V266Z',
    ),
    line(back, 1.6, 'M66 229V241M42 236V266M86 236V266'),
  ],
}

/** An umbrella in the rain. */
const umbrella: Drawing = {
  top: 138,
  draw: ([back, ink, main, second], random) => [
    moving(
      { seconds: 0.8, from: { x: 3, y: -4 }, to: { x: -5, y: 14 } },
      line(
        second,
        2.6,
        repeat(26, (index) => {
          const x = 4 + index * 7.8
          const y = 146 + random() * 118
          return x > 24 && x < 178 && y > 178 ? '' : `M${x} ${y}l-4 14`
        }),
      ),
    ),
    moving(
      {
        seconds: 2.2,
        from: { turn: -3 },
        to: { turn: 5 },
        around: [100, 270],
      },
      line(ink, 4, 'M100 154V268q0 11 -11 11t-11 -11'),
      fill(
        main,
        'M30 222A70 68 0 0 1 170 222Q158 209 146.7 222Q135 209 123.3 222Q111.7 209 100 222Q88 209 76.7 222Q65 209 53.3 222Q42 209 30 222Z',
      ),
      line(back, 1.8, 'M100 155Q74 180 76.7 220M100 155Q126 180 123.3 220'),
    ),
  ],
}

/** An open window, and the moon outside. */
const openWindow: Drawing = {
  top: 140,
  draw: ([back, ink, main, second], random) => {
    const hill = 222 + random() * 12
    return [
      fill(ink, box(42, 140, 116, 128)),
      fill(second, box(50, 148, 100, 112)),
      moving(
        { seconds: 5, to: { x: -46, y: -4 } },
        fill(main, circle(126, 180, 15)),
      ),
      fill(
        back,
        `M50 ${hill}Q76 ${hill - 24} 102 ${hill + 4}T150 ${hill - 8}V260H50Z`,
      ),
      fill(
        ink,
        box(97, 146, 6, 116),
        box(48, 202, 104, 5),
        box(32, 268, 136, 9),
      ),
      fill(main, 'M112 246h24l-4 22h-16Z'),
      moving(
        { seconds: 2, from: { turn: -4 }, to: { turn: 5 }, around: [124, 248] },
        fill(
          main,
          leaf(124, 248, -34, 30, 7),
          leaf(124, 248, 0, 36, 7),
          leaf(124, 248, 34, 30, 7),
        ),
      ),
    ]
  },
}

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

/** Hills, a ball and confetti. */
const hills: Drawing = {
  top: 136,
  draw: ([, ink, main, second], random) => [
    fill(second, `M0 300V230Q50 ${190 - random() * 24} 100 228T200 218V300Z`),
    fill(main, 'M0 300V262Q60 230 120 262T200 256V300Z'),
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
    const cloud = (x: number, y: number) =>
      circle(x, y, 13) +
      circle(x + 17, y - 7, 16) +
      circle(x + 36, y, 13) +
      box(x, y - 2, 36, 15)
    const x = 100 + random() * 12
    return [
      fill(second, 'M0 300V268Q54 238 108 270T200 262V300Z'),
      moving(
        { seconds: 3, from: { y: 4 }, to: { y: -5, x: 6 } },
        fill(
          main,
          `M${x - 42} 182a42 42 0 0 1 84 0q0 26 -30 50h-24q-30 -24 -30 -50Z`,
        ),
        fill(
          second,
          `M${x - 17} 182a17 42 0 0 1 34 0q0 26 -11 50h-12q-11 -24 -11 -50Z`,
        ),
        line(ink, 1.6, `M${x - 11} 232l2 14M${x + 11} 232l-2 14`),
        fill(ink, box(x - 10, 245, 20, 14)),
      ),
      moving({ seconds: 4.5, to: { x: 18 } }, fill(ink, cloud(12, 236))),
      moving({ seconds: 5.5, to: { x: -16 } }, fill(ink, cloud(146, 262))),
    ]
  },
}

/** A little boat on big waves. */
const boat: Drawing = {
  top: 136,
  draw: ([, ink, main, second], random) => {
    const gull = (x: number, y: number) => `M${x} ${y}q5 -7 9 0q5 -7 9 0`
    return [
      line(
        ink,
        2.6,
        gull(20 + random() * 12, 160),
        gull(156, 172 + random() * 10),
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
        fill(main, 'M95 150V228H50Q86 196 95 150Z'),
        fill(second, 'M106 160Q136 190 144 228H106Z'),
        fill(ink, 'M46 236H156Q148 266 126 268H74Q52 264 46 236Z'),
      ),
      moving({ seconds: 2, to: { x: 22 } }, fill(main, wave(-90, 272))),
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
  draw: ([, ink, dark, light]) => [
    moving(
      { seconds: 3, from: { turn: -5 }, to: { turn: 8 }, around: [100, 130] },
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
    fill(dark, 'M92 284q0 -34 8 -34t8 34Z', circle(100, 243, 7)),
  ],
}

/** The two masks of the theatre. */
const masks: Drawing = {
  top: 154,
  draw: ([back, ink, , light]) => {
    const face = (x: number) =>
      `M${x - 38} 166Q${x} 154 ${x + 38} 166V208Q${x + 36} 252 ${x} 262Q${x - 36} 252 ${x - 38} 208Z`
    return [
      moving(
        {
          seconds: 2.4,
          from: { turn: 8 },
          to: { turn: 15 },
          around: [136, 214],
        },
        fill(ink, face(136)),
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
        { ...fill(light, face(66)), stroke: back, width: 4 },
        line(back, 5, 'M42 190Q51 202 60 190M72 190Q81 202 90 190'),
        fill(back, 'M42 218Q66 230 90 218Q84 246 66 246T42 218Z'),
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
  top: 136,
  draw: ([back, , main, second], random) => {
    const words = 116 + random() * 50
    return [
      line(
        second,
        2.6,
        `M16 286q5 -13 9 0${'t9 0'.repeat(Math.round((words - 40) / 9))}`,
      ),
      moving(
        {
          seconds: 1.5,
          from: { turn: -2 },
          to: { turn: 5, x: 5 },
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
    ),
    drawings: [windows, readingLamp, umbrella, openWindow],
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
    ),
    drawings: [hills, balloon, boat],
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
    ),
    drawings: [spotlight, masks],
  },
  poetry: {
    font: 'cormorant',
    size: 16,
    colours: colours(
      ['#eef3e2', '#1f3b2b', '#3f7f57', '#e39b3b'],
      ['#f3dfe6', '#49203b', '#a4456f', '#e58f65'],
      ['#dcecf5', '#15354a', '#2f7ea6', '#f0a03c'],
      ['#2f2a4d', '#f6efff', '#b9a3f0', '#f3b86b'],
    ),
    drawings: [branch, quill],
  },
} satisfies Record<string, Style>
