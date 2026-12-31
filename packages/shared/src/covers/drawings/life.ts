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
  repeat,
} from '../shapes'
import { bird, moon, oneOf, star, times } from './parts'
import type { Colours, Drawing, Style } from './style'

// --------------------------------------- inspiration and self-improvement

/** The sun rises over steps that go up. */
const sunrise: Drawing = {
  top: 136,
  draw: ([back, , main, second], random) => {
    const steps = 4 + Math.floor(random() * 2)
    const height = 62 / steps
    const half = (step: number) => 30 + (step * 70) / (steps - 1)
    return [
      moving(
        { seconds: 4, from: { y: 10 }, to: { y: -4 } },
        line(
          main,
          5,
          repeat(9, (index) => {
            const angle = -80 + index * 20
            const end = index % 2 ? 78 : 94
            return `M${at(100, 238, angle, 60)}L${at(100, 238, angle, end)}`
          }),
        ),
        fill(main, circle(100, 238, 46)),
      ),
      fill(
        second,
        repeat(steps, (step) =>
          box(
            100 - half(step),
            238 + step * height,
            half(step) * 2,
            height + 1,
          ),
        ),
      ),
      line(
        back,
        2,
        repeat(
          steps - 1,
          (step) =>
            `M${100 - half(step)} ${238 + (step + 1) * height}h${half(step) * 2}`,
        ),
      ),
    ]
  },
}

/** A paper plane on its way to a star. */
const paperPlane: Drawing = {
  top: 136,
  draw: ([, ink, main, second], random) => {
    const low = 276 + random() * 12
    return [
      {
        ...line(
          second,
          3.4,
          `M8 ${low}C64 292 104 262 88 230S38 212 50 242S104 256 126 214`,
        ),
        dashes: '2 9',
      },
      moving(
        {
          seconds: 1.6,
          from: { turn: -8, grow: 0.92 },
          to: { turn: 14, grow: 1.05 },
          around: [46, 164],
        },
        fill(
          main,
          `M${Array.from({ length: 10 }, (_, index) => at(46, 164, index * 36, index % 2 ? 9 : 22)).join('L')}Z`,
        ),
      ),
      moving(
        { seconds: 2.4, from: { x: -8, y: 12 }, to: { x: 4, y: -3 } },
        fill(ink, 'M112 206L186 152L160 238L142 212Z'),
        fill(main, 'M142 212L186 152L136 230Z'),
      ),
      line(
        second,
        4,
        repeat(7, () => dot(20 + random() * 160, 262 + random() * 30)),
      ),
    ]
  },
}

// ---------------------------------------------------- food and cooking

/** A warm plate, a fork and a knife. */
const plate: Drawing = {
  top: 130,
  draw: ([back, , white, food], random) => {
    const turn = random() * 360
    const on = (angle: number, distance: number, size: number) => {
      const [x, y] = at(100, 224, angle + turn, distance)
        .split(' ')
        .map(Number)
      return circle(x ?? 0, y ?? 0, size)
    }
    return [
      fill(white, circle(100, 224, 60)),
      fill(food, circle(100, 224, 44)),
      fill(back, on(0, 18, 12), on(130, 17, 15)),
      fill(white, on(235, 24, 7)),
      ...[0, 1, 2].map((index) =>
        moving(
          { seconds: 1.6 + index * 0.3, to: { y: -5 } },
          line(white, 4, `M${76 + index * 24} 158q7 -5 0 -10t0 -10`),
        ),
      ),
      line(white, 4, 'M18 186v80M12 182v22h12v-22M184 184q-10 24 0 44v38'),
    ]
  },
}

/** Slices of orange and lemon. */
const citrus: Drawing = {
  top: 138,
  draw: ([, , white, rind], random) =>
    (
      [
        [62, 184, 38],
        [142, 210, 44],
        [76, 262, 34],
      ] as const
    ).map(([x, y, radius], index) =>
      moving(
        {
          seconds: 4 + index,
          from: { turn: random() * 40 },
          to: { turn: 40 + (index % 2 ? -70 : 70) },
          around: [x, y],
        },
        fill(rind, circle(x, y, radius)),
        fill(white, circle(x, y, radius * 0.86)),
        fill(
          rind,
          repeat(8, (part) => {
            const angle = part * 45
            const inner = at(x, y, angle, radius * 0.1)
            return `M${inner}L${at(x, y, angle - 17, radius * 0.76)}A${radius * 0.76} ${radius * 0.76} 0 0 1 ${at(x, y, angle + 17, radius * 0.76)}Z`
          }),
        ),
      ),
    ),
}

// --------------------------------------------------- sports and games

/** A ball that jumps over a chequered floor. */
const ball: Drawing = {
  top: 134,
  draw: ([, , main, second], random) => {
    const x = 60 + random() * 16
    return [
      fill(
        second,
        repeat(5, (row) =>
          repeat(6, (column) => {
            const size = 24 + row * 9
            return (row + column) % 2
              ? `M${100 + (column - 3) * size} ${206 + row * 20}h${size}l${(column - 2) * 9} 20h${-(size + 9)}Z`
              : ''
          }),
        ),
      ),
      moving(
        { seconds: 1.2, to: { x: 56, y: -72 } },
        fill(main, circle(x, 232, 21)),
      ),
    ]
  },
}

/** A pawn and a rook. */
const chess: Drawing = {
  top: 150,
  draw: ([, ink, main, second]) => [
    fill(
      second,
      repeat(
        4,
        (index) =>
          box(index * 50 + 25, 274, 25, 13) + box(index * 50, 287, 25, 13),
      ),
    ),
    moving(
      { seconds: 1.8, to: { x: -8, y: 4 } },
      fill(
        ink,
        'M112 158h12v9h9v-9h14v9h9v-9h12v26l-9 9v50h-38v-50l-9 -9Z',
        box(108, 242, 64, 9),
        'M104 251h72l4 18H100Z',
      ),
    ),
    moving(
      { seconds: 1.8, to: { x: 10, y: 3 } },
      fill(
        main,
        circle(62, 196, 19),
        box(44, 213, 36, 7),
        'M52 220h20l8 32H44Z',
        'M36 252h52l5 18H31Z',
      ),
    ),
  ],
}

// --------------------------------------------------- farms and gardens

const SUNLIGHT = '#fff6d8'

/** Young plants in three rows. */
const seedlings: Drawing = {
  top: 158,
  draw: ([, , green, earth]) =>
    [0, 1, 2].flatMap((row) => [
      {
        ...fill(earth, `M0 ${206 + row * 34}q100 -26 200 0V310H0Z`),
        opacity: 0.55 + row * 0.22,
      },
      ...[0, 1, 2, 3, 4].map((place) => {
        const x = 22 + place * 39 + (row % 2) * 8
        const y = 204 + row * 34
        return moving(
          {
            seconds: 1.4 + place * 0.15,
            from: { turn: -7 },
            to: { turn: 9 },
            around: [x, y],
          },
          line(green, 2.5, `M${x} ${y}v-20`),
          fill(green, leaf(x, y - 12, -46, 23, 8), leaf(x, y - 14, 46, 23, 8)),
        )
      }),
    ]),
}

/** A barn, a field and the morning sun. */
const barn: Drawing = {
  top: 142,
  draw: ([back, ink, green, earth], random) => {
    const side = random() < 0.5 ? 0 : 1
    const x = side ? 116 : 32
    return [
      moving(
        { seconds: 4, from: { y: 10 }, to: { y: -4 } },
        fill(SUNLIGHT, circle(side ? 60 : 146, 180, 28)),
      ),
      fill(green, 'M0 300V226Q100 214 200 226V300Z'),
      line(
        back,
        3,
        repeat(
          9,
          (index) =>
            `M${100 + (index - 4) * 9} 222L${100 + (index - 4) * 44} 302`,
        ),
      ),
      fill(
        ink,
        `M${x} 232V188L${x + 10} 172L${x + 28} 162L${x + 46} 172L${x + 56} 188V232Z`,
      ),
      fill(earth, box(x + 18, 204, 20, 28), box(x + 23, 180, 10, 10)),
      line(ink, 2, `M${x + 18} 204l20 28M${x + 38} 204l-20 28`),
    ]
  },
}

// -------------------------------------------------- health and medicine

/** Help spreads in circles. */
const heartbeat: Drawing = {
  top: 132,
  draw: ([, , main, second]) => [
    ...[0, 1, 2].map((index) =>
      moving(
        {
          seconds: 1.1 + index * 0.12,
          to: { grow: 1.09 },
          around: [100, 216],
        },
        line(second, 7 - index * 2, circle(100, 216, 36 + index * 19)),
      ),
    ),
    fill(main, 'M88 190h24v14h14v24h-14v14H88v-14H74v-24h14Z'),
  ],
}

/** A mortar with herbs. */
const mortar: Drawing = {
  top: 138,
  draw: ([, , main, second], random) => [
    moving(
      {
        seconds: 1.1,
        from: { turn: -8 },
        to: { turn: 12 },
        around: [104, 232],
      },
      line(main, 13, 'M108 222L146 156'),
    ),
    moving(
      { seconds: 2.2, from: { turn: -4 }, to: { turn: 5 }, around: [76, 214] },
      line(second, 3, `M78 216Q72 184 ${58 + random() * 10} 152`),
      fill(
        second,
        leaf(76, 206, -68, 36, 10),
        leaf(75, 196, 44, 34, 10),
        leaf(71, 180, -62, 32, 9),
        leaf(70, 172, 40, 30, 9),
      ),
    ),
    fill(
      main,
      box(40, 212, 120, 11),
      'M48 221H152Q150 262 122 272V282H138V290H62V282H78V272Q50 262 48 221Z',
    ),
    line(second, 5, 'M62 240H138'),
  ],
}

// ---------------------------------------------- inventions and machines

const gear = (x: number, y: number, radius: number, teeth: number) =>
  `M${Array.from({ length: teeth * 4 }, (_, index) =>
    at(
      x,
      y,
      ((index + 0.5) * 360) / (teeth * 4),
      index % 4 < 2 ? radius : radius * 0.8,
    ),
  ).join('L')}Z`

/** Three wheels that turn each other. */
const gears: Drawing = {
  top: 134,
  draw: ([back, , main, second]) =>
    (
      [
        [72, 216, 50, 10, 72],
        [143, 170, 33, 7, -103],
        [146, 260, 29, 6, -120],
      ] as const
    ).map(([x, y, radius, teeth, turn], index) =>
      moving(
        { seconds: 4, to: { turn }, around: [x, y] },
        fill(index ? second : main, gear(x, y, radius, teeth)),
        fill(back, circle(x, y, radius * 0.34)),
      ),
    ),
}

/** Somebody has an idea. */
const lightBulb: Drawing = {
  top: 136,
  draw: ([back, , main, second]) => [
    moving(
      { seconds: 1, from: { opacity: 0.25 }, to: { opacity: 1 } },
      line(
        main,
        5,
        repeat(9, (index) => {
          const angle = -112 + index * 28
          return `M${at(100, 206, angle, 53)}L${at(100, 206, angle, 65)}`
        }),
      ),
    ),
    fill(
      main,
      'M60 206a40 40 0 0 1 80 0q0 20 -15 33q-6 6 -6 13H81q0 -7 -6 -13Q60 226 60 206Z',
    ),
    line(back, 3, 'M90 250V214l-8 -12M110 250V214l8 -12M90 214q5 -8 10 0t10 0'),
    fill(
      second,
      box(80, 255, 40, 8),
      box(80, 266, 40, 8),
      'M84 277h32l-8 11H92Z',
    ),
  ],
}

// -------------------------------------------------- business and money

/** Coins that pile up. */
const coins: Drawing = {
  top: 158,
  draw: ([, , main, second], random) =>
    [0, 1, 2, 3, 4].flatMap((pile) => {
      const count = 2 + pile + Math.floor(random() * 2)
      const coin = (index: number) => {
        const [x, y] = [20 + pile * 34, 276 - index * 15]
        return `M${x + 4} ${y}h19a4 4 0 0 1 4 4v4a4 4 0 0 1 -4 4h-19a4 4 0 0 1 -4 -4v-4a4 4 0 0 1 4 -4Z`
      }
      return [
        fill(
          main,
          repeat(count - 1, (index) => (index % 2 ? '' : coin(index))),
        ),
        fill(
          second,
          repeat(count - 1, (index) => (index % 2 ? coin(index) : '')),
        ),
        moving(
          { seconds: 1.2 + pile * 0.2, to: { y: -14 } },
          fill((count - 1) % 2 ? second : main, coin(count - 1)),
        ),
      ]
    }),
}

/** A line that goes up, most of the time. */
const market: Drawing = {
  top: 130,
  draw: ([, ink, main, second], random) => {
    const heights = [36, 52, 44, 72, 88].map((height) => height + random() * 14)
    const points = heights.map(
      (height, index) => [30 + index * 34, 270 - height - 18] as const,
    )
    const [lastX, lastY] = points[4] ?? [166, 150]
    return [
      fill(
        second,
        ...heights.map((height, index) =>
          box(18 + index * 34, 282 - height, 24, height),
        ),
      ),
      line(ink, 3, 'M12 284H188'),
      line(
        main,
        5,
        `M${points.map(([x, y]) => `${x} ${y.toFixed(1)}`).join('L')}`,
      ),
      fill(main, ...points.slice(0, 4).map(([x, y]) => circle(x, y, 6))),
      moving(
        { seconds: 1.1, from: { y: 3 }, to: { y: -5 } },
        fill(main, circle(lastX, lastY, 14)),
        fill(second, circle(lastX, lastY, 7)),
      ),
    ]
  },
}

// ------------------------------------------------- letters and diaries

/** A letter comes out of its envelope. */
const envelope: Drawing = {
  top: 134,
  draw: ([back, ink, paper, second]) => {
    const pen = back === '#6b2136' || back === '#1f3d4d' ? back : ink
    return [
      fill(second, 'M26 208L100 156L174 208V282H26Z'),
      moving(
        { seconds: 2.4, to: { y: -20 } },
        fill(paper, box(42, 160, 116, 108)),
        {
          ...line(pen, 2, 'M54 176h92M54 189h92M54 202h92M54 215h50'),
          opacity: 0.6,
        },
      ),
      fill(second, 'M26 208L100 256L174 208V286H26Z'),
      line(back, 2, 'M26 286L88 244M174 286L112 244'),
    ]
  },
}

/** A postcard with its stamp and postmark. */
const postcard: Drawing = {
  top: 140,
  draw: ([back, ink, paper, second], random) => {
    const pen = back === '#6b2136' || back === '#1f3d4d' ? back : ink
    return [
      moving(
        { seconds: 3, from: { turn: 7 }, to: { turn: 11 }, around: [100, 220] },
        fill(second, box(20, 162, 160, 112)),
      ),
      moving(
        {
          seconds: 3,
          from: { turn: -4 },
          to: { turn: -7 },
          around: [100, 220],
        },
        fill(paper, box(20, 162, 160, 112)),
        {
          ...line(
            pen,
            2.2,
            `M100 176V262M112 224h${50 + random() * 8}M112 238h${40 + random() * 16}M112 252h${28 + random() * 20}M30 186h56M30 200h${40 + random() * 16}M30 214h52M30 228h${30 + random() * 20}`,
          ),
          opacity: 0.6,
        },
        fill(second, box(144, 172, 26, 32)),
        fill(paper, leaf(157, 200, 0, 24, 9)),
        line(
          pen,
          2,
          circle(130, 192, 15),
          circle(130, 192, 10),
          'M146 186h26M146 194h26',
        ),
      ),
    ]
  },
}

// ----------------------------------------------------- war and military

/** A star above the signs of rank. */
const ranks: Drawing = {
  top: 132,
  draw: ([, ink, main, second]) => [
    ...[0, 1, 2, 3].map((index) =>
      moving(
        { seconds: 1.4 + index * 0.25, to: { y: -7 } },
        fill(
          index % 2 ? second : main,
          `M40 ${224 + index * 25}l60 -34l60 34v17l-60 -34l-60 34Z`,
        ),
      ),
    ),
    moving(
      { seconds: 3, to: { turn: 20 }, around: [100, 162] },
      fill(
        ink,
        'M100 135l8 18l20 2l-15 13l5 20l-18 -11l-18 11l5 -20l-15 -13l20 -2Z',
      ),
    ),
  ],
}

/** A medal on its ribbon. */
const medal: Drawing = {
  top: 134,
  draw: ([back, ink, main, second], random) => {
    const points = 5 + Math.floor(random() * 3)
    return [
      moving(
        {
          seconds: 1.8,
          from: { turn: -7 },
          to: { turn: 7 },
          around: [100, 140],
        },
        fill(second, 'M66 140H92L116 204H92Z'),
        fill(ink, 'M134 140H108L84 204H108Z'),
        fill(main, circle(100, 238, 42)),
        fill(back, circle(100, 238, 33)),
        fill(
          main,
          `M${Array.from({ length: points * 2 }, (_, index) =>
            at(100, 238, (index * 180) / points, index % 2 ? 11 : 26),
          ).join('L')}Z`,
        ),
      ),
    ]
  },
}

// -------------------------------------------------------------- travel

/** A road into the mountains. */
const mountainRoad: Drawing = {
  top: 140,
  draw: ([, ink, road, mountain], random) => {
    const birds = 1 + oneOf(random, 3)
    const trees = 1 + oneOf(random, 3)
    return [
      moving(
        { seconds: 7, to: { x: 84, y: -4 } },
        fill(road, circle(56, 172, 24)),
      ),
      fill(mountain, 'M0 226L52 168L96 214L142 158L200 222V310H0Z'),
      line(
        ink,
        2.4,
        repeat(birds, (index) =>
          bird(88 + index * 15, 162 + (index % 2) * 13, 7),
        ),
      ),
      fill(road, 'M80 310Q190 276 118 254T122 214Q104 236 88 250T28 310Z'),
      fill(
        ink,
        repeat(trees, (index) => {
          const [x, y] = [176 - index * 15, 256 - (index % 2) * 12]
          return `M${x} ${y - 26}l9 24h-7v8h-4v-8h-7Z`
        }),
      ),
      moving(
        { seconds: 4, to: { x: 44, y: -32 } },
        fill(ink, circle(62, 288, 5)),
      ),
    ]
  },
}

/** A train on a high bridge. */
const viaduct: Drawing = {
  top: 140,
  draw: ([back, ink, light, bridge], random) => {
    const skyX = 40 + random() * 110
    const sky = random() < 0.5 ? circle(skyX, 174, 22) : moon(skyX, 172, 21)
    return [
      fill(light, sky),
      moving(
        { seconds: 3.6, from: { x: -34 }, to: { x: 30 } },
        fill(
          ink,
          box(30, 196, 40, 20),
          box(74, 196, 40, 20),
          'M118 216V190H134V198H150V188H158V198H164L170 216Z',
        ),
        fill(
          back,
          box(36, 201, 8, 7),
          box(48, 201, 8, 7),
          box(60, 201, 6, 7),
          box(80, 201, 8, 7),
          box(92, 201, 8, 7),
          box(104, 201, 6, 7),
          box(122, 194, 8, 8),
        ),
        moving(
          {
            seconds: 1.2,
            from: { opacity: 0.35 },
            to: { opacity: 0.8, y: -5 },
          },
          fill(
            ink,
            circle(150, 176, 7),
            circle(136, 168, 9),
            circle(116, 162, 11),
          ),
        ),
      ),
      fill(bridge, box(0, 216, 200, 90)),
      fill(
        back,
        repeat(
          4,
          (index) => `M${8 + index * 50} 304V256a18 20 0 0 1 36 0V304Z`,
        ),
      ),
      line(light, 3, 'M0 224H200'),
    ]
  },
}

/** A globe, and a plane on its way around it. */
const globe: Drawing = {
  top: 152,
  draw: ([back, ink, light, land], random) => {
    const tilt = -30 + random() * 20
    const stars = 3 + oneOf(random, 4)
    return [
      line(
        light,
        4,
        repeat(stars, (index) =>
          dot(
            (index % 2 ? 156 : 14) + random() * 30,
            (index % 2 ? 250 : 162) + random() * 36,
          ),
        ),
      ),
      fill(light, circle(100, 216, 58)),
      moving(
        { seconds: 5, from: { x: -7 }, to: { x: 8 } },
        fill(
          land,
          'M66 184q14 -12 28 -6t4 16t-14 12t-6 18t-14 -12t2 -28Z',
          'M112 206q14 -8 26 0t4 22t-18 20t-10 -20t-2 -22Z',
          'M88 248q8 -4 12 2t-8 10t-4 -12Z',
        ),
      ),
      line(
        back,
        1.8,
        oval(100, 216, 24, 58),
        'M42 216H158M50 188H150M50 244H150',
      ),
      { ...line(ink, 2.6, oval(100, 216, 78, 22, tilt)), dashes: '2 8' },
      moving(
        { seconds: 2.6, from: { x: -8, y: 5 }, to: { x: 8, y: -5 } },
        fill(ink, 'M150 178l22 -12q6 -2 7 3l-24 14l-4 12l-5 -8l-11 -2Z'),
      ),
    ]
  },
}

/** A suitcase that has seen the world. */
const suitcase: Drawing = {
  top: 144,
  draw: ([, ink, light, land], random) => {
    const isLeft = random() < 0.5
    const isSunny = random() < 0.5
    const turn = oneOf(random, 25) - 12
    const [round, flat] = isLeft ? [74, 126] : [126, 74]
    const tag = isLeft ? 114 : 86
    return [
      moving(
        {
          seconds: 1.8,
          from: { turn: -3 },
          to: { turn: 3 },
          around: [100, 288],
        },
        line(ink, 7, 'M76 178V164Q76 154 86 154H114Q124 154 124 164V178'),
        fill(
          land,
          'M18 188Q18 176 30 176H170Q182 176 182 188V276Q182 288 170 288H30Q18 288 18 276Z',
        ),
        { ...line(ink, 8, 'M36 176V288M164 176V288'), flat: true },
        fill(light, circle(round, 212, 25)),
        fill(
          land,
          isSunny ? circle(round + 7, 203, 6) : moon(round + 7, 203, 7),
          `M${round - 19} 222l13 -17l9 10l6 -6l10 13q-19 20 -38 0Z`,
        ),
        moving(
          { seconds: 2, from: { turn }, to: { turn }, around: [flat, 254] },
          fill(light, box(flat - 24, 239, 48, 30)),
          fill(land, star(flat - 11, 254, 9)),
          line(
            land,
            2.6,
            `M${flat + 3} 248h14M${flat + 3} 254h14M${flat + 3} 260h8`,
          ),
        ),
        moving(
          {
            seconds: 0.9,
            from: { turn: 14 },
            to: { turn: -12 },
            around: [tag, 158],
          },
          line(ink, 2, `M${tag} 158V180`),
          fill(light, `M${tag} 176l8 8v18h-16v-18Z`),
        ),
      ),
    ]
  },
}

const CAMEL =
  'M2 -24Q6 -34 15 -33Q20 -48 28 -48Q36 -48 39 -33Q45 -29 48 -37L50 -48Q51 -54 58 -53L64 -49L63 -45L56 -45L54 -31Q52 -20 43 -19L42 0H38L37 -18L33 0H29L31 -18H17L15 0H11L12 -18L7 0H3L6 -18Q1 -18 2 -24Z'

/** Camels on their way over the dunes. */
const caravan: Drawing = {
  top: 136,
  draw: ([, ink, light, land], random) => {
    const camels = 2 + oneOf(random, 2)
    const skyX = 40 + random() * 120
    const isDay = random() < 0.5
    return [
      fill(light, isDay ? circle(skyX, 160, 20) : moon(skyX, 160, 19)),
      fill(land, 'M0 234Q46 198 104 222T200 204V310H0Z'),
      moving(
        { seconds: 6, from: { x: -14 }, to: { x: 12 } },
        ...Array.from({ length: camels }, (_, index) => {
          const place = { x: 122 - index * 64, y: 256 }
          return moving(
            {
              seconds: 0.9 + index * 0.2,
              from: place,
              to: { ...place, y: 253 },
            },
            fill(ink, CAMEL),
            fill(light, 'M16 -34Q28 -30 40 -34L38 -22H18Z'),
          )
        }),
      ),
      fill(light, 'M0 256Q50 236 104 250T200 244V310H0Z'),
      fill(land, 'M0 290Q70 250 200 282V310H0Z'),
    ]
  },
}

/** A lighthouse shows the way. */
const lighthouse: Drawing = {
  top: 138,
  draw: ([, ink, light, land], random) => {
    const gulls = 1 + oneOf(random, 3)
    const side = random() < 0.5 ? 1 : -1
    // The tower is a little wider at the bottom.
    const band = (y: number) => {
      const half = 16 + Math.round((y - 176) / 10)
      return `M${100 - half} ${y}H${100 + half}l2 18H${98 - half}Z`
    }
    return [
      ...([-1, 1] as const).map((way) =>
        moving(
          {
            seconds: 2.4,
            from: { opacity: way === side ? 0.75 : 0.15 },
            to: { opacity: way === side ? 0.15 : 0.75 },
          },
          fill(light, `M100 164L${100 + way * 110} 142V192Z`),
        ),
      ),
      fill(light, 'M84 176H116L126 280H74Z'),
      fill(land, band(186), band(222), band(258)),
      fill(
        ink,
        'M84 158Q100 134 116 158Z',
        box(78, 174, 44, 6),
        box(87, 157, 4, 18),
        box(109, 157, 4, 18),
      ),
      fill(light, circle(100, 166, 7)),
      fill(ink, 'M36 284Q56 260 84 268Q120 262 146 272Q162 276 168 286Z'),
      line(
        ink,
        2.4,
        ...Array.from({ length: gulls }, (_, index) =>
          bird(100 + side * (44 + index * 17), 216 + (index % 2) * 14, 8),
        ),
      ),
      moving(
        { seconds: 2.6, from: { x: -12 }, to: { x: 4 } },
        fill(land, `M-20 284${repeat(12, () => 'q10 -10 20 0')}V310H-20Z`),
      ),
    ]
  },
}

// ---------------------------------------------- society and everyday life

/** A street where people switch on the light. */
const street: Drawing = {
  top: 146,
  draw: ([back, ink, main, second], random) =>
    [0, 1, 2, 3, 4].flatMap((index) => {
      const x = index * 42 - 6
      const height = 70 + random() * 56
      const window = box(x + 14, 312 - height, 14, 16)
      return [
        fill(
          index % 2 ? second : main,
          `M${x} 300V${(300 - height).toFixed(1)}L${x + 21} ${(274 - height).toFixed(1)}L${x + 42} ${(300 - height).toFixed(1)}V300Z`,
        ),
        fill(ink, window),
        moving(
          {
            seconds: 1.7,
            from: { opacity: 0 },
            to: { opacity: 1 },
            delay: index * 0.5,
          },
          fill(back, window),
        ),
      ]
    }),
}

/** Many people, and one who stands out. */
const crowd: Drawing = {
  top: 164,
  draw: ([back, ink, main, second], random) => {
    const chosen = 1 + Math.floor(random() * 3)
    const person = (x: number, y: number) =>
      `${circle(x, y, 14)}M${x - 24} ${y + 60}v-14q0 -28 24 -28t24 28v14Z`
    const row = (y: number, shift: number, without = -1) => ({
      ...fill(
        second,
        repeat(5, (index) =>
          index === without ? '' : person(index * 50 + shift, y),
        ),
      ),
      stroke: back,
      width: 3,
    })
    const [x, y] = [chosen * 50 - 24, 218]
    return [
      row(182, 0),
      row(222, -24, chosen),
      moving(
        { seconds: 1.3, to: { y: -9 } },
        { ...fill(main, person(x, y)), stroke: back, width: 3 },
        line(ink, 3, `M${x - 5} ${y + 2}q5 5 10 0`),
      ),
      row(264, 0),
    ]
  },
}

// --------------------------------------------------------------- other

const PAGE = '#fffdf6'

/** An open book. */
const openBook: Drawing = {
  top: 172,
  draw: ([, , main, second]) => [
    fill(
      main,
      'M100 206Q62 178 16 190V278Q66 266 100 288Q134 266 184 278V190Q138 178 100 206Z',
    ),
    fill(
      PAGE,
      'M100 198Q64 172 24 182V264Q66 256 100 278Q134 256 176 264V182Q136 172 100 198Z',
    ),
    line(
      second,
      2.4,
      repeat(
        4,
        (index) =>
          `M40 ${200 + index * 13}Q66 ${196 + index * 13} 88 ${209 + index * 13}M160 ${200 + index * 13}Q134 ${196 + index * 13} 112 ${209 + index * 13}`,
      ),
    ),
    moving(
      {
        seconds: 1.8,
        from: { widen: 0.94 },
        to: { widen: -0.94 },
        around: [100, 230],
      },
      fill(PAGE, 'M100 198Q136 172 176 182V264Q134 256 100 278Z'),
      {
        ...line(second, 1.6, 'M100 198Q136 172 176 182V264Q134 256 100 278'),
        opacity: 0.7,
      },
    ),
  ],
}

/** A few books on a shelf. */
const bookshelf: Drawing = {
  top: 144,
  draw: ([, ink, main, second], random) => {
    let x = 20
    const books = [main, second, ink, second, main, ink].map(
      (colour, index) => {
        const width = 18 + random() * 9
        const height = 74 + random() * 40
        const book = fill(colour, box(x, 276 - height, width, height))
        x += width + 3
        return index === 2
          ? moving({ seconds: 1.8, to: { y: -12 } }, book)
          : book
      },
    )
    return [...books, fill(main, box(8, 276, 184, 9))]
  },
}

// --------------------------------------------------------------- adult

/** A fan of folded paper that opens a little and closes again. */
const paperFan: Drawing = {
  top: 172,
  draw: ([, ink, main, second]) => [
    ...times(9, (index) => {
      const turn = -64 + index * 16
      return moving(
        { seconds: 3, to: { turn: turn * -0.14 }, around: [100, 282] },
        line(ink, 3, `M100 282L${at(100, 282, turn, 64)}`),
        fill(
          index % 2 ? second : main,
          `M${at(100, 282, turn - 9, 48)}L${at(100, 282, turn - 9, 92)}L${at(100, 282, turn, 97)}L${at(100, 282, turn + 9, 92)}L${at(100, 282, turn + 9, 48)}Z`,
        ),
      )
    }),
    fill(ink, circle(100, 282, 7)),
  ],
}

/** A book with a lock, and its key on a ribbon. */
const lockedBook: Drawing = {
  top: 140,
  draw: ([back, ink, main, second]) => [
    fill(second, box(38, 156, 104, 132)),
    fill(main, box(30, 150, 104, 132)),
    line(back, 3, 'M44 150V282'),
    fill(second, box(90, 202, 60, 24)),
    fill(ink, circle(112, 214, 15)),
    fill(back, circle(112, 211, 4), 'M110 212h4l2 11h-8Z'),
    moving(
      { seconds: 2, from: { turn: -9 }, to: { turn: 9 }, around: [164, 168] },
      line(second, 3, 'M164 168V204'),
      line(ink, 5, circle(164, 213, 9), 'M164 222V256M164 246h9M164 255h9'),
    ),
    line(second, 3, 'M134 168H164'),
  ],
}

/** A window late at night. The curtains are closed, and there is still light. */
const closedCurtains: Drawing = {
  top: 140,
  draw: ([, ink, main, second]) => [
    fill(ink, box(46, 156, 108, 132)),
    moving(
      {
        seconds: 3.4,
        from: { widen: 1 },
        to: { widen: 0.94 },
        around: [40, 220],
      },
      fill(main, 'M40 156H97Q92 222 98 288H40Z'),
      line(second, 3, 'M56 160V286M70 160V286M84 160V286'),
    ),
    moving(
      {
        seconds: 3.4,
        from: { widen: 1 },
        to: { widen: 0.94 },
        around: [160, 220],
      },
      fill(main, 'M160 156H103Q108 222 102 288H160Z'),
      line(second, 3, 'M144 160V286M130 160V286M116 160V286'),
    ),
    line(second, 7, 'M32 152H168'),
  ],
}

// ------------------------------------------------------------- the styles

const colours = (...sets: Colours[]) => sets

export const LIFE = {
  'inspiration-and-self-improvement': {
    font: 'josefin',
    size: 13.5,
    colours: colours(
      ['#ffd9c2', '#4a1c2e', '#f2683c', '#8f3b5c'],
      ['#12355b', '#fff6df', '#ffc145', '#3f7cac'],
      ['#e9f3d8', '#1d3b2f', '#f29f05', '#3f8f6b'],
      ['#5a2a6e', '#fff1ea', '#ffb35c', '#a45fb8'],
    ),
    drawings: [sunrise, paperPlane],
  },
  'food-and-cooking': {
    font: 'abril',
    size: 14,
    colours: colours(
      ['#c4391f', '#fff6e4', '#fff6e4', '#ffc24b'],
      ['#1f6f54', '#fff6e4', '#fff6e4', '#f2784b'],
      ['#ffd36b', '#4a1d10', '#ffffff', '#d7432f'],
      ['#5b2333', '#ffeede', '#fff3e6', '#f0a63a'],
    ),
    drawings: [plate, citrus],
  },
  'sports-and-games': {
    font: 'oswald',
    size: 13.5,
    capitals: true,
    colours: colours(
      ['#0c6e43', '#ffffff', '#ffd23f', '#0a5133'],
      ['#f4a13a', '#231405', '#fff7e6', '#c4591f'],
      ['#1f4fbf', '#ffffff', '#ff6b4a', '#163a8f'],
      ['#e6e0d2', '#1c1c24', '#d1383f', '#9aa7b8'],
    ),
    drawings: [ball, chess],
  },
  'farms-and-gardens': {
    font: 'dmSerif',
    size: 14,
    colours: colours(
      ['#d7efc0', '#1d3a16', '#3c8b3a', '#7a4a24'],
      ['#ffcf70', '#3b1d08', '#2f7d46', '#8a4b22'],
      ['#1f5a3a', '#f3fbe6', '#a6d95b', '#5a3517'],
      ['#cfe6f2', '#17324a', '#4f8f3a', '#b0632f'],
    ),
    drawings: [seedlings, barn],
  },
  'health-and-medicine': {
    font: 'instrument',
    size: 13.5,
    colours: colours(
      ['#0b7672', '#ffffff', '#ffffff', '#ff8b7c'],
      ['#f7f3ea', '#123c3c', '#e2493b', '#9ed3cb'],
      ['#c93528', '#ffffff', '#ffffff', '#ffb3a6'],
      ['#dbe4fa', '#1d2a5c', '#3f5fd0', '#f2a08a'],
    ),
    drawings: [heartbeat, mortar],
  },
  'inventions-and-machines': {
    font: 'oswald',
    size: 13.5,
    capitals: true,
    colours: colours(
      ['#e9e4d8', '#1d2b33', '#d9552b', '#3f6d80'],
      ['#1b2f3f', '#f2f6f8', '#f2a03d', '#5d8ba5'],
      ['#b83726', '#fff4e6', '#ffd27a', '#5e1710'],
      ['#f3c74a', '#21262b', '#2f5d73', '#b5452c'],
    ),
    drawings: [gears, lightBulb],
  },
  'business-and-money': {
    font: 'josefin',
    size: 13.5,
    colours: colours(
      ['#0d3b2e', '#f5f8e8', '#f3c13a', '#2c7a5c'],
      ['#f3c13a', '#1e2a12', '#0d5c46', '#fff5cf'],
      ['#2b2350', '#f7f2ff', '#ffc857', '#6250a8'],
      ['#e3ecef', '#14303d', '#c8553d', '#7fa8b8'],
    ),
    drawings: [coins, market],
  },
  'letters-and-diaries': {
    font: 'cormorant',
    size: 16,
    colours: colours(
      ['#c9dcf2', '#1b2c52', '#ffffff', '#d9483b'],
      ['#6b2136', '#ffeae0', '#fff3ea', '#e8a04a'],
      ['#f6d9c4', '#4a1f1a', '#fffaf4', '#2f6f73'],
      ['#1f3d4d', '#f4f1e6', '#fff8ea', '#e0785a'],
    ),
    drawings: [envelope, postcard],
  },
  'war-and-military': {
    font: 'alfa',
    size: 14,
    colours: colours(
      ['#3f4a2a', '#f5efd6', '#d9a72e', '#6b7a45'],
      ['#7a1f1f', '#f9ead0', '#f0b43c', '#a53434'],
      ['#1f2d3a', '#f1ece0', '#d94b32', '#3d5468'],
      ['#d9cfb4', '#2a2718', '#8c2f22', '#8a8a55'],
    ),
    drawings: [ranks, medal],
  },
  travel: {
    font: 'josefin',
    size: 14,
    colours: colours(
      ['#f29e4c', '#2b1504', '#fff0cf', '#c4532d'],
      ['#1f6f8b', '#ffffff', '#ffd166', '#124f66'],
      ['#d9ead3', '#1b3a2d', '#fffbe8', '#5a9a78'],
      ['#4a2f63', '#fff1f3', '#ffb489', '#7a5299'],
      ['#b5382c', '#fff2e2', '#ffcf7a', '#7a1f20'],
      ['#bfe0ea', '#12334a', '#fff6dc', '#e0703f'],
      ['#f6c445', '#2b1c08', '#fff8e4', '#2f8579'],
    ),
    drawings: [mountainRoad, viaduct, globe, suitcase, caravan, lighthouse],
    shuffle: 3362043,
  },
  'society-and-everyday-life': {
    font: 'instrument',
    size: 13,
    colours: colours(
      ['#22324a', '#ffffff', '#ff8552', '#3e567a'],
      ['#ffd9c7', '#3a1e2c', '#d1495b', '#66335a'],
      ['#dfeee9', '#17342f', '#e08a2e', '#4a8c82'],
      ['#5c2f2a', '#fff3e4', '#f4b860', '#8f4f45'],
    ),
    drawings: [street, crowd],
  },
  adult: {
    font: 'playfair',
    size: 13.5,
    colours: colours(
      ['#2b1526', '#fbeadf', '#c9576b', '#7a3553'],
      ['#f3e4e1', '#3a1424', '#94324f', '#cf9a8f'],
      ['#1f1c33', '#f4ecd8', '#c9a45c', '#5d5686'],
      ['#6b1d33', '#ffeedd', '#e9a987', '#a14560'],
      ['#e6e0ec', '#2c1b3a', '#6d4a86', '#b59ac4'],
    ),
    drawings: [paperFan, lockedBook, closedCurtains],
    shuffle: 94,
  },
  other: {
    font: 'literata',
    size: 13.5,
    colours: colours(
      ['#0e363b', '#eef6f4', '#ffdf9e', '#5b8f8e'],
      ['#e9f0ef', '#0b2024', '#0b6a6f', '#a9c6c3'],
      ['#4a3b52', '#faf2f4', '#e6b8a2', '#8f7a99'],
      ['#f1e4d0', '#33241a', '#a65a3a', '#c9a98a'],
    ),
    drawings: [openBook, bookshelf],
  },
} satisfies Record<string, Style>
