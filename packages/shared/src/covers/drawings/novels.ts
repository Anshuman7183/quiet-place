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
import { crescent, eitherSide, farBird, oneOf, times, wave } from './parts'
import type { Drawing } from './style'

/** A house at night. Some windows light up. */
const windows: Drawing = {
  top: 132,
  draw: ([, , light, dark], random) => {
    const pane = (index: number) =>
      box(20 + (index % 6) * 28, 132 + Math.floor(index / 6) * 28, 19, 20)
    // The first one is always lit. The others go on and off.
    const start = oneOf(random, 36)
    const lit = times(6, (index) => (start + index * 7 + oneOf(random, 6)) % 36)
    return [
      fill(dark, repeat(36, pane)),
      fill(light, pane(lit[0] ?? 0)),
      ...lit.slice(1).map((index, order) =>
        moving(
          {
            seconds: 1.7,
            from: { opacity: order % 3 ? 0 : 1 },
            to: { opacity: order % 3 ? 1 : 0 },
            delay: order * 0.6,
          },
          fill(light, pane(index)),
        ),
      ),
    ]
  },
}

/** A chair, a lamp and a book. */
const readingLamp: Drawing = {
  top: 142,
  draw: ([back, ink, light, dark], random) => {
    const books = 1 + oneOf(random, 4)
    const pictures = oneOf(random, 3)
    return [
      fill(dark, box(0, 274, 200, 26)),
      line(
        dark,
        4,
        ['', box(22, 146, 44, 28), box(16, 146, 22, 28) + box(48, 146, 22, 28)][
          pictures
        ] ?? '',
      ),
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
      fill(
        ink,
        repeat(books, (index) =>
          box(116 + ((index * 5) % 7), 269 - index * 7, 24, 5),
        ),
      ),
    ]
  },
}

/** An umbrella in the rain. */
const umbrella: Drawing = {
  top: 138,
  draw: ([back, ink, main, second], random) => {
    const side = eitherSide(random)
    const isStriped = random() < 0.5
    return [
      moving(
        { seconds: 0.8, from: { x: 3, y: -4 }, to: { x: -5, y: 14 } },
        line(
          second,
          2.6,
          repeat(26, (index) => {
            const x = 4 + index * 7.8
            const y = 146 + random() * 118
            return x > 24 && x < 178 && y > 178
              ? ''
              : `M${x.toFixed(1)} ${y.toFixed(1)}l-4 14`
          }),
        ),
      ),
      moving(
        {
          seconds: 2.2,
          from: { turn: side * -3 },
          to: { turn: side * 5 },
          around: [100, 270],
        },
        line(ink, 4, `M100 154V268q0 11 ${side * -11} 11t${side * -11} -11`),
        fill(
          main,
          'M30 222A70 68 0 0 1 170 222Q158 209 146.7 222Q135 209 123.3 222Q111.7 209 100 222Q88 209 76.7 222Q65 209 53.3 222Q42 209 30 222Z',
        ),
        ...(isStriped
          ? [
              fill(
                ink,
                'M100 154Q74 180 76.7 222Q88 209 100 222Z',
                'M100 154Q126 180 123.3 222Q135 209 146.7 222Q144 178 100 154Z',
              ),
            ]
          : [
              line(
                back,
                1.8,
                'M100 155Q74 180 76.7 220M100 155Q126 180 123.3 220',
              ),
            ]),
      ),
    ]
  },
}

/** An open window, and the sky outside. */
const openWindow: Drawing = {
  top: 140,
  draw: ([back, ink, main, second], random) => {
    const hill = 222 + random() * 12
    const isNight = random() < 0.5
    const leaves = 3 + 2 * oneOf(random, 2)
    const stars = 2 + oneOf(random, 4)
    return [
      fill(ink, box(42, 140, 116, 128)),
      fill(second, box(50, 148, 100, 112)),
      line(
        ink,
        2.6,
        isNight
          ? repeat(stars, () => dot(56 + random() * 88, 154 + random() * 40))
          : repeat(1 + oneOf(random, 2), (index) =>
              farBird(54 + random() * 20, 164 + index * 18 + random() * 8),
            ),
      ),
      moving(
        { seconds: 5, to: { x: -46, y: -4 } },
        fill(main, isNight ? crescent(126, 180, 15) : circle(126, 180, 15)),
      ),
      fill(back, `M50 ${hill.toFixed(1)}q26 -24 52 4t48 -12V260H50Z`),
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
          repeat(leaves, (index) => {
            const angle = (index - (leaves - 1) / 2) * (leaves > 3 ? 24 : 34)
            return leaf(124, 248, angle, 36 - Math.abs(angle) / 6, 7)
          }),
        ),
      ),
    ]
  },
}

/** Tea that is still too hot. */
const teacup: Drawing = {
  top: 134,
  draw: ([back, ink, main, second], random) => {
    const side = eitherSide(random)
    const wisps = 2 + oneOf(random, 2)
    const pattern = oneOf(random, 3)
    const x = 100 - side * 12
    return [
      fill(second, box(0, 277, 200, 23)),
      ...times(wisps, (index) =>
        moving(
          {
            seconds: 1.8 + index * 0.4,
            from: { y: 4, opacity: 0.8 },
            to: { y: -6, opacity: 0.3 },
          },
          line(
            ink,
            5,
            `M${x + (index - (wisps - 1) / 2) * 26} 190q-11 -12 0 -24t0 -22`,
          ),
        ),
      ),
      line(
        main,
        10,
        `M${x + side * 50} 214q${side * 34} -6 ${side * 30} 16t${side * -40} 22`,
      ),
      fill(
        main,
        `M${x - 54} 202H${x + 54}V212Q${x + 54} 258 ${x + 24} 270H${x - 24}Q${x - 54} 258 ${x - 54} 212Z`,
      ),
      [
        line(back, 5, `M${x - 50} 224H${x + 50}M${x - 47} 236H${x + 47}`),
        line(
          back,
          9,
          repeat(5, (index) => dot(x - 40 + index * 20, 222)),
          repeat(4, (index) => dot(x - 30 + index * 20, 240)),
        ),
        fill(
          back,
          repeat(5, (index) => leaf(x, 258, (index - 2) * 32, 38, 8)),
        ),
      ][pattern] as Shape,
      fill(
        ink,
        `M${x - 78} 268H${x + 78}Q${x + 66} 282 ${x + 40} 282H${x - 40}Q${x - 66} 282 ${x - 78} 268Z`,
      ),
    ]
  },
}

/** Three keys on a ring. */
const keys: Drawing = {
  top: 138,
  draw: ([back, ink, main], random) => {
    const first = oneOf(random, 3)
    return [
      ...[-1, 1, 0].map((place, order) => {
        const teeth = oneOf(random, 3)
        const length = 280 - oneOf(random, 14)
        const colour = place ? ink : main
        const shape = (first + order) % 3
        const bow = [
          line(colour, 8, circle(100, 211, 14)),
          line(colour, 8, 'M100 194L116 211L100 228L84 211Z'),
          fill(
            colour,
            circle(100, 203, 10),
            circle(89, 218, 10),
            circle(111, 218, 10),
          ),
        ][shape] as Shape
        return moving(
          {
            seconds: 2.2 + order * 0.3,
            from: { turn: place * 44 - 4 },
            to: { turn: place * 44 + 5 },
            around: [100, 170],
          },
          bow,
          line(
            colour,
            8,
            `M100 ${shape === 2 ? 222 : 228}V${length}M100 ${length - 2}h${12 + teeth * 3}M100 ${length - 15}h${16 - teeth * 3}`,
          ),
          ...(shape === 2 ? [fill(back, circle(100, 212, 4))] : []),
        )
      }),
      line(ink, 5, circle(100, 170, 28)),
    ]
  },
}

/** Somebody comes home late. */
const stairs: Drawing = {
  top: 132,
  draw: ([, ink, main, second], random) => {
    const side = eitherSide(random)
    const step = 1 + oneOf(random, 4)
    const hasHat = random() < 0.5
    const hasCase = random() < 0.5
    const across = (x: number) => (side === 1 ? x : 200 - x)
    const [x, y] = [across(12 + step * 24), 279 - step * 16]
    const steps = `V282${`h${side * 24}v-16`.repeat(6)}H${across(200)}`
    return [
      fill(second, `M${across(0)} 300${steps}V300Z`),
      line(main, 6, `M${across(0)} 282${steps}`),
      fill(main, box(across(174) - 15, 138, 30, 46)),
      moving(
        {
          seconds: 2.2,
          from: { widen: 0.35 },
          to: { widen: 0.75 },
          around: [across(174) + side * 15, 160],
        },
        fill(ink, box(across(174) - 15, 138, 30, 45)),
      ),
      line(ink, 5, `M${across(174) - 15} 183V136h30V183`),
      fill(
        ink,
        circle(x, y - 50, 8),
        `M${x} ${y - 43}q9 0 10 14l2 19h-5v10h-5v-10h-4v10h-5v-10h-5l2 -19q1 -14 10 -14Z`,
        hasHat ? box(x - 13, y - 56, 26, 4) + box(x - 7, y - 66, 14, 11) : '',
      ),
      ...(hasCase
        ? [
            line(ink, 2.6, `M${x - side * 24 - 4} ${y + 4}v-4h8v4`),
            fill(ink, box(x - side * 24 - 10, y + 3, 20, 13)),
          ]
        : []),
    ]
  },
}

/** Light behind a door, and a letter on the floor. */
const doorAjar: Drawing = {
  top: 130,
  draw: ([back, ink, main, second], random) => {
    const side = eitherSide(random)
    const tilt = random() * 40 - 20
    const isPanelled = random() < 0.5
    const hinge = 100 - side * 38
    const letter = 100 + side * (8 + random() * 26)
    return [
      fill(second, box(0, 254, 200, 46)),
      { ...fill(main, 'M64 254H136L172 300H28Z'), opacity: 0.45 },
      fill(main, box(62, 134, 76, 120)),
      moving(
        {
          seconds: 3.4,
          from: { widen: 0.78 },
          to: { widen: 0.42 },
          around: [hinge, 200],
        },
        fill(ink, box(62, 134, 76, 120)),
        isPanelled
          ? line(back, 3, box(73, 146, 54, 38), box(73, 198, 54, 44))
          : line(back, 3, 'M81 134V254M100 134V254M119 134V254'),
        fill(main, circle(100 + side * 29, 192, 4.5)),
      ),
      line(ink, 6, 'M62 254V134H138V254'),
      {
        ...fill(
          ink,
          polygon(
            [
              [letter - 17, 266],
              [letter + 17, 266],
              [letter + 17, 288],
              [letter - 17, 288],
            ],
            tilt,
            [letter, 277],
          ),
        ),
        stroke: back,
        width: 2,
      },
    ]
  },
}

/** A table for two. */
const tableForTwo: Drawing = {
  top: 136,
  draw: ([back, ink, main, second], random) => {
    const isCandle = random() < 0.5
    const flowers = 3 + oneOf(random, 3)
    const drinker = eitherSide(random)
    const chair = (x: number, side: number) =>
      `M${x - 15} 244V204q0 -20 15 -20t15 20V244M${x - 6} 187V244M${x + 6} 187V244M${x - 19} 244H${x + 19}M${x - 16} 246l${side < 0 ? -3 : 0} 42M${x + 16} 246l${side < 0 ? 0 : 3} 42`
    return [
      fill(second, circle(100, 208, 70), box(0, 286, 200, 14)),
      line(ink, 5, chair(34, -1), chair(166, 1)),
      line(ink, 6, 'M100 260V286M84 287H116'),
      fill(
        main,
        'M56 226H144L152 264q-9 9 -17 0q-9 9 -17.5 0q-9 9 -17.5 0q-9 9 -17.5 0q-9 9 -17.5 0q-9 9 -17 0Z',
      ),
      line(back, 2, 'M58 236H146'),
      line(ink, 3, `M${100 + drinker * 28} 225v-8m-6 -14q0 11 6 11t6 -11Z`),
      ...(isCandle
        ? [
            fill(ink, box(95, 184, 10, 38), box(88, 221, 24, 5)),
            moving(
              {
                seconds: 0.7,
                from: { turn: -4 },
                to: { turn: 5, grow: 0.9 },
                around: [100, 183],
              },
              fill(main, leaf(100, 183, 0, 30, 9)),
            ),
          ]
        : [
            moving(
              {
                seconds: 2.1,
                from: { turn: -4 },
                to: { turn: 4 },
                around: [100, 208],
              },
              ...times(flowers, (index) => {
                const angle = (index - (flowers - 1) / 2) * 24
                const [x, y] = at(100, 210, angle, 48 - Math.abs(angle) / 5)
                  .split(' ')
                  .map(Number)
                return [
                  line(ink, 2.4, `M100 208L${x} ${y}`),
                  fill(main, circle(x ?? 0, y ?? 0, 8.5)),
                ]
              }).flat(),
            ),
            fill(ink, 'M91 204H109L106 212Q114 224 104 226H96Q86 224 94 212Z'),
          ]),
    ]
  },
}

/** A coat and a hat on their hook. */
const coat: Drawing = {
  top: 134,
  draw: ([back, ink, main, second], random) => {
    const isBowler = random() < 0.5
    const hasScarf = random() < 0.6
    const buttons = 2 + oneOf(random, 3)
    const side = eitherSide(random)
    return [
      fill(second, box(0, 150, 200, 14)),
      line(ink, 6, dot(34, 157), dot(166, 157)),
      moving(
        {
          seconds: 2.6,
          from: { turn: -1.5 },
          to: { turn: 2.5 },
          around: [100, 157],
        },
        fill(
          ink,
          'M86 184L64 192Q51 197 49 214L42 266H59L65 226L62 292H138L135 226L141 266H158L151 214Q149 197 136 192L114 184Q100 192 86 184Z',
        ),
        line(back, 2.2, 'M84 185L100 220L116 185M100 220V291'),
        line(
          back,
          5,
          repeat(buttons, (index) => dot(107, 232 + index * 13)),
        ),
        ...(hasScarf
          ? [
              moving(
                {
                  seconds: 1.7,
                  from: { turn: 3 },
                  to: { turn: -6 },
                  around: [100 + side * 12, 192],
                },
                fill(
                  main,
                  `M${100 + side * 5} 192h${side * 15}l${side * 3} 62h${side * -15}Z`,
                ),
              ),
              fill(main, 'M80 180Q100 192 120 180L123 192Q100 208 77 192Z'),
            ]
          : [fill(main, circle(100 + side * 26, 212, 6))]),
        fill(
          main,
          isBowler
            ? 'M74 168q0 -32 26 -32t26 32Z'
            : 'M73 168L78 142Q88 134 100 142Q112 134 122 142L127 168Z',
          oval(100, 169, 42, 7),
        ),
        line(back, 4, 'M74 160H126'),
      ),
    ]
  },
}

/** A cage with an open door, and the bird is out. */
const birdcage: Drawing = {
  top: 134,
  draw: ([, ink, main, second], random) => {
    const side = eitherSide(random)
    const x = 100 - side * 26
    const height = random() * 5
    const friends = oneOf(random, 3)
    const isLeft = random() < 0.4 // another bird stays inside
    const [birdX, birdY] = [100 + side * 62, 190 - height]
    return [
      fill(second, `M${x - 46} 270V206a46 46 0 0 1 92 0V270Z`),
      line(
        ink,
        3.4,
        `M${x - 46} 270V206a46 46 0 0 1 92 0V270M${x - 46} 206H${x + 46}M${x - side * 24} 167V270M${x} 160V270M${x + side * 24} 167V206M${x + side * 24} 252V270M${x} 206h${side * 46}M${x} 252h${side * 46}`,
      ),
      line(ink, 3.4, circle(x, 151, 7)),
      line(
        ink,
        3.4,
        `M${x + side * 46} 206l${side * 24} -7V245L${x + side * 46} 252M${x + side * 58} 203V248`,
      ),
      fill(ink, box(x - 54, 268, 108, 11)),
      line(
        ink,
        2.4,
        repeat(friends, (index) =>
          farBird(
            100 + side * (76 - index * 14) - 9,
            222 + index * 24 + random() * 8,
          ),
        ),
      ),
      ...(isLeft
        ? [
            fill(
              main,
              circle(x - side * 8, 232, 8),
              leaf(x - side, 230, side * -138, 40, 13),
            ),
            fill(main, `M${x - side} 229l${side * 9} 3l${side * -9} 4Z`),
          ]
        : []),
      moving(
        { seconds: 1.8, from: { y: 3 }, to: { x: side * 8, y: -8 } },
        fill(
          main,
          circle(birdX + side * 8, birdY - 4, 8.5),
          leaf(birdX + side * 14, birdY - 6, side * -112, 50, 13),
        ),
        fill(
          main,
          `M${birdX + side * 14} ${birdY - 9}l${side * 11} 3l${side * -11} 4Z`,
        ),
        moving(
          {
            seconds: 0.4,
            from: { turn: side * -8 },
            to: { turn: side * 26 },
            around: [birdX, birdY],
          },
          fill(main, leaf(birdX + side * 3, birdY + 2, side * -34, 40, 12)),
        ),
      ),
    ]
  },
}

/** A lighthouse at night. */
const lighthouse: Drawing = {
  top: 132,
  draw: ([, ink, main, second], random) => {
    const x = 78 + oneOf(random, 3) * 22
    const stripes = 2 + oneOf(random, 2)
    const stars = 2 + oneOf(random, 5)
    const wide = (y: number) => 13 + ((y - 188) / 88) * 9
    return [
      line(
        ink,
        3,
        repeat(stars, (index) =>
          dot(12 + index * 30 + random() * 24, 206 + random() * 44),
        ),
      ),
      moving(
        {
          seconds: 2.6,
          from: { turn: -4, opacity: 0.6 },
          to: { turn: 5, opacity: 0.3 },
          around: [x, 174],
        },
        fill(main, `M${x} 174L-20 150V200Z`, `M${x} 174L220 150V200Z`),
      ),
      fill(
        ink,
        `M${x - 13} 188H${x + 13}L${x + 22} 280H${x - 22}Z`,
        box(x - 20, 183, 40, 6),
        `M${x - 15} 165L${x} 146L${x + 15} 165Z`,
        box(x - 11, 163, 22, 22),
      ),
      fill(main, box(x - 6, 167, 12, 16)),
      fill(
        second,
        repeat(stripes, (index) => {
          const y = 198 + index * (stripes > 2 ? 26 : 36)
          const [top, foot] = [wide(y), wide(y + 13)]
          return `M${(x - top).toFixed(1)} ${y}h${(2 * top).toFixed(1)}L${(x + foot).toFixed(1)} ${y + 13}h${(-2 * foot).toFixed(1)}Z`
        }),
      ),
      moving({ seconds: 2.2, to: { x: -22 } }, fill(second, wave(-40, 272))),
    ]
  },
}

/** A bench under a street lamp, in the fog. */
const streetLamp: Drawing = {
  top: 132,
  draw: ([, ink, main, second], random) => {
    const side = eitherSide(random)
    const x = 100 - side * 36
    const bench = 100 + side * 40
    const forgotten = oneOf(random, 3)
    return [
      moving(
        {
          seconds: 3,
          from: { grow: 1 },
          to: { grow: 0.88 },
          around: [x, 178],
        },
        { ...fill(main, circle(x, 178, 46)), opacity: 0.25 },
        { ...fill(main, circle(x, 178, 32)), opacity: 0.4 },
      ),
      fill(second, box(0, 284, 200, 16)),
      fill(main, `M${x - 12} 164H${x + 12}L${x + 8} 192H${x - 8}Z`),
      line(
        ink,
        3,
        `M${x - 12} 164L${x - 8} 192H${x + 8}L${x + 12} 164M${x} 152v-3`,
      ),
      fill(ink, `M${x - 16} 164Q${x} 146 ${x + 16} 164Z`),
      line(
        ink,
        6,
        `M${x} 194V284M${x - 9} 284H${x + 9}M${x - 10} 206H${x + 10}`,
      ),
      line(
        ink,
        5,
        `M${bench - 32} 236H${bench + 32}M${bench - 32} 246H${bench + 32}M${bench - 34} 262H${bench + 34}M${bench - 26} 236V284M${bench + 26} 236V284`,
      ),
      [
        fill(main, box(bench - 8, 254, 20, 5), box(bench - 5, 248, 18, 5)),
        fill(
          main,
          `M${bench - 9} 257q0 -14 9 -14t9 14Z`,
          box(bench - 15, 255, 30, 4),
        ),
        fill(main, circle(bench + 12, 252, 7), box(bench - 14, 256, 20, 4)),
      ][forgotten] as Shape,
      ...times(3, (index) => {
        const start = random() * 90
        return moving(
          {
            seconds: 4 + index,
            from: { x: index % 2 ? 12 : -12, opacity: 0.9 },
            to: { x: index % 2 ? -14 : 14, opacity: 0.5 },
          },
          line(
            second,
            7,
            `M${(start - 10).toFixed(1)} ${206 + index * 18}h${60 + index * 14}M${(start + 100).toFixed(1)} ${212 + index * 18}h34`,
          ),
        )
      }),
    ]
  },
}

/** A bicycle with something nice on it. */
const bicycle: Drawing = {
  top: 134,
  draw: ([, ink, main, second], random) => {
    const side = eitherSide(random)
    const hasBalloon = random() < 0.5
    const flowers = 3 + oneOf(random, 3)
    const spokes = 4 + oneOf(random, 3)
    const across = (x: number) => (side === 1 ? x : 200 - x)
    const wheel = (x: number) => [
      moving(
        { seconds: 3, to: { turn: side * 80 }, around: [across(x), 250] },
        line(
          ink,
          1.6,
          repeat(
            spokes,
            (index) =>
              `M${at(across(x), 250, (index * 180) / spokes, 32)}L${at(across(x), 250, (index * 180) / spokes + 180, 32)}`,
          ),
        ),
      ),
      line(ink, 5, circle(across(x), 250, 33)),
    ]
    return [
      fill(second, box(0, 284, 200, 16)),
      ...wheel(44),
      ...wheel(156),
      ...(hasBalloon
        ? [
            moving(
              {
                seconds: 2.4,
                from: { turn: side * -8 },
                to: { turn: side * 6 },
                around: [across(74), 196],
              },
              line(ink, 1.8, `M${across(74)} 196V176`),
              fill(
                main,
                oval(across(74), 157, 18, 21),
                leaf(across(74), 184, 0, 12, 6),
              ),
            ),
          ]
        : []),
      line(
        main,
        6,
        `M${across(44)} 250L${across(78)} 206H${across(134)}L${across(94)} 250H${across(44)}M${across(94)} 250L${across(74)} 198M${across(131)} 192L${across(136)} 206L${across(156)} 250`,
      ),
      line(
        ink,
        6,
        `M${across(62)} 197H${across(86)}M${across(131)} 192L${across(128)} 180H${across(146)}`,
      ),
      line(ink, 4, circle(across(94), 250, 7)),
      ...(hasBalloon
        ? []
        : [
            moving(
              {
                seconds: 1.6,
                from: { turn: -4 },
                to: { turn: 5 },
                around: [across(160), 196],
              },
              ...times(flowers, (index) => {
                const x = across(146 + index * (28 / (flowers - 1)))
                const y = 170 + ((index * 7) % 13)
                return [
                  line(ink, 2, `M${x.toFixed(1)} ${y}L${across(160)} 200`),
                  fill(main, circle(x, y, 7)),
                ]
              }).flat(),
            ),
            fill(
              ink,
              `M${across(142)} 190H${across(180)}L${across(175)} 212H${across(147)}Z`,
            ),
          ]),
    ]
  },
}

/** A cat on the roof. */
const roofCat: Drawing = {
  top: 134,
  draw: ([back, ink, main, second], random) => {
    const side = eitherSide(random)
    const across = (x: number) => 100 + side * (x - 100)
    const x = across(74)
    const stars = 2 + oneOf(random, 4)
    const isLit = random() < 0.5
    const [ear, window] = [oneOf(random, 5), across(128)]
    return [
      line(
        ink,
        3,
        repeat(stars, (index) =>
          dot(
            across(134 + ((index * 23) % 56) + random() * 8),
            142 + index * 9,
          ),
        ),
      ),
      fill(second, circle(x + side * (random() * 24 - 8), 184, 48)),
      moving(
        {
          seconds: 1.5,
          from: { turn: side * -8 },
          to: { turn: side * 12 },
          around: [x + side * 16, 232],
        },
        line(
          ink,
          7,
          `M${x + side * 12} 233q${side * 28} 4 ${side * 26} -18t${side * 12} -16`,
        ),
      ),
      fill(
        ink,
        `M${x - 21} 237Q${x - 23} 200 ${x} 190Q${x + 23} 200 ${x + 21} 237Z`,
        `M${x - 16} 184L${x - 15} ${158 + ear}L${x - 5} 168H${x + 5}L${x + 15} ${158 + ear}L${x + 16} 184Q${x} 208 ${x - 16} 184Z`,
      ),
      fill(
        second,
        box(across(148) - 13, 200, 26, 50),
        box(across(148) - 17, 194, 34, 8),
      ),
      fill(main, 'M-10 300L30 236H170L210 300Z'),
      line(
        back,
        2,
        repeat(3, (row) =>
          repeat(
            7 + row,
            (index) =>
              `M${30 - row * 11 + index * 20 + (row % 2) * 4} ${243 + row * 18}q8 10 16 0`,
          ),
        ),
      ),
      {
        ...fill(isLit ? ink : back, box(window - 15, 252, 30, 28)),
        stroke: back,
        width: 4,
      },
      line(isLit ? back : main, 3, `M${window} 252v28M${window - 15} 266h30`),
    ]
  },
}

/** A swing under a big tree. */
const treeSwing: Drawing = {
  top: 134,
  draw: ([, ink, main, second], random) => {
    const side = eitherSide(random)
    const across = (x: number) => 100 + side * (x - 100)
    const fallen = 3 + oneOf(random, 5)
    return [
      fill(second, 'M0 300V282Q100 264 200 282V300Z'),
      fill(
        ink,
        `M${across(56)} 286Q${across(66)} 270 ${across(66)} 200H${across(82)}Q${across(82)} 270 ${across(92)} 286Z`,
      ),
      moving(
        {
          seconds: 1.7,
          from: { turn: -13 },
          to: { turn: 15 },
          around: [across(132), 190],
        },
        line(ink, 2.6, `M${across(121)} 190V258M${across(143)} 190V258`),
        line(ink, 6, `M${across(118)} 259H${across(146)}`),
      ),
      fill(
        main,
        circle(across(44), 192, 28),
        circle(across(74), 168, 34),
        circle(across(114), 166, 30),
        circle(across(146), 184, 26),
        circle(across(94), 194, 26),
        circle(across(66), 206, 18),
      ),
      moving(
        { seconds: 2.4, from: { y: -3 }, to: { x: side * 7, y: 5 } },
        fill(
          main,
          repeat(fallen, () =>
            leaf(
              16 + random() * 168,
              228 + random() * 40,
              random() * 180,
              12,
              4.5,
            ),
          ),
        ),
      ),
    ]
  },
}

/** A goldfish that swims in its bowl. */
const goldfish: Drawing = {
  top: 136,
  draw: ([back, ink, main, second], random) => {
    const side = eitherSide(random)
    const depth = random() * 22
    const bubbles = 2 + oneOf(random, 4)
    const plants = 2 + oneOf(random, 3)
    const [x, y] = [100 + side * 16, 212 + depth]
    return [
      line(ink, 6, 'M30 285H170'),
      fill(
        second,
        'M41 190H159A66 66 0 0 1 132 272Q100 284 68 272A66 66 0 0 1 41 190Z',
      ),
      moving(
        {
          seconds: 2.2,
          from: { turn: -4 },
          to: { turn: 5 },
          around: [100 - side * 28, 276],
        },
        fill(
          back,
          repeat(plants, (index) =>
            leaf(
              100 - side * (16 + index * 5),
              280,
              side * (10 - index * 18),
              66 - index * 12,
              6,
            ),
          ),
        ),
      ),
      moving(
        { seconds: 1.4, from: { y: 4 }, to: { y: -5 } },
        line(
          ink,
          2,
          repeat(bubbles, (index) =>
            circle(
              x + side * (18 + (index % 2) * 7),
              y - 14 - index * 9,
              2 + (index % 3),
            ),
          ),
        ),
      ),
      moving(
        { seconds: 2.8, from: { x: 0 }, to: { x: side * -18, y: -5 } },
        moving(
          {
            seconds: 0.5,
            from: { widen: 1 },
            to: { widen: 0.7 },
            around: [x - side * 14, y],
          },
          fill(
            main,
            `M${x - side * 12} ${y}l${side * -24} -15q${side * 7} 15 0 30Z`,
          ),
        ),
        fill(
          main,
          leaf(x + side * 24, y, 270 * side, 46, 17),
          leaf(x + side * 8, y - 11, side * -72, 22, 6),
        ),
        fill(back, circle(x + side * 13, y - 3, 2.6)),
      ),
      line(
        ink,
        5,
        'M62 146H138M68 148Q34 164 34 208Q34 246 66 278H134Q166 246 166 208Q166 164 132 148',
      ),
    ]
  },
}

export const NOVELS: readonly Drawing[] = [
  windows,
  readingLamp,
  umbrella,
  openWindow,
  teacup,
  keys,
  stairs,
  doorAjar,
  tableForTwo,
  coat,
  birdcage,
  lighthouse,
  streetLamp,
  bicycle,
  roofCat,
  treeSwing,
  goldfish,
]
