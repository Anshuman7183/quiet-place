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
import { below, darkFirst, farFrom, moon, star } from './details'
import type { Colours, Drawing, Style } from './style'

// ------------------------------------------------------------- history

/** A temple on layers of old ground. */
const temple: Drawing = {
  top: 144,
  draw: ([, ink, main, second], random) => {
    const isDay = random() < 0.6
    const columns = 4 + below(random, 2)
    return [
      moving(
        { seconds: 7, to: { x: -96, y: -2 } },
        fill(main, isDay ? circle(150, 172, 22) : moon(150, 170, 20)),
      ),
      ...[0, 1, 2, 3, 4].map((index) =>
        fill(
          index % 2 ? main : second,
          `M0 ${206 + index * 20}${repeat(9, (step) => `L${step * 25} ${(200 + index * 20 + random() * 13).toFixed(1)}`)}V310H0Z`,
        ),
      ),
      fill(
        ink,
        repeat(columns, (index) =>
          box(58 + (index * 66) / (columns - 1), 176, 13 - columns, 48),
        ),
        'M50 178L95.5 152L142 178Z',
        box(50, 222, 92, 7),
      ),
    ]
  },
}

/** A castle with flags in the wind. */
const castle: Drawing = {
  top: 136,
  draw: ([back, ink, main, second], random) => {
    const tower = (x: number, y: number, width: number) =>
      box(x, y, width, 280 - y) +
      repeat(3, (index) => box(x - 3 + (index * (width - 2)) / 2, y - 9, 8, 11))
    const lit = below(random, 3)
    const windows = [
      box(54, 204, 7, 13),
      box(97, 194, 7, 13),
      box(139, 212, 7, 13),
    ]
    const flag = (x: number, y: number) => [
      line(ink, 2.4, `M${x} ${y}V${y + 38}`),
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
      ...flag(142, 158 - below(random, 9)),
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
        ...windows.filter((_, index) => index !== lit),
      ),
      fill(main, windows[lit] ?? ''),
      fill(second, 'M0 300V276Q100 256 200 276V300Z'),
    ]
  },
}

/** Sand runs through an hourglass. */
const hourglass: Drawing = {
  top: 134,
  draw: ([, ink, main, second], random) => {
    const level = 172 + below(random, 19)
    const heap = 238 + below(random, 19)
    const wide = Math.round(38 - (level - 152) / 3)
    return [
      moving(
        { seconds: 3, from: { turn: -4 }, to: { turn: 8 }, around: [100, 216] },
        fill(
          second,
          'M62 152Q62 196 95 216Q62 236 62 280H138Q138 236 105 216Q138 196 138 152Z',
        ),
        fill(
          main,
          `M${100 - wide} ${level}H${100 + wide}Q${98 + wide * 0.75} 200 101 213H99Q${102 - wide * 0.75} 200 ${100 - wide} ${level}Z`,
          `M66 278Q72 ${heap + 8} 100 ${heap}Q128 ${heap + 8} 134 278Z`,
        ),
        {
          ...line(main, 2.6, `M100 212V${heap + 2}`),
          dashes: '5 3',
          flat: true,
        },
        fill(ink, box(50, 143, 100, 11), box(50, 278, 100, 11)),
        line(ink, 3.4, 'M56 152V280M144 152V280'),
      ),
    ]
  },
}

/** A ship from the north, with shields along its side. */
const longship: Drawing = {
  top: 138,
  draw: ([, ink, main, second], random) => {
    const skyX = random() < 0.5 ? 24 : 176
    const sky = random() < 0.5 ? circle(skyX, 162, 15) : moon(skyX, 162, 15)
    const shields = 4 + below(random, 2)
    const shieldX = (index: number) => 100 + (index - (shields - 1) / 2) * 23
    const hasStripes = random() < 0.6
    return [
      fill(main, sky),
      moving(
        { seconds: 3, from: { x: -12 }, to: { x: 4 } },
        fill(second, `M-20 260${repeat(12, () => 'q10 -12 20 0')}V310H-20Z`),
      ),
      moving(
        {
          seconds: 2.4,
          from: { turn: -4 },
          to: { turn: 4 },
          around: [100, 262],
        },
        line(ink, 4, 'M100 146V240'),
        fill(
          main,
          'M52 160Q100 152 148 160Q158 192 148 222Q100 211 52 222Q62 192 52 160Z',
        ),
        hasStripes
          ? {
              ...line(
                second,
                12,
                'M76 157Q84 190 76 215M100 156V216M124 157Q116 190 124 215',
              ),
              flat: true,
            }
          : fill(second, star(100, 187, 22, 8)),
        line(ink, 4, 'M50 159Q100 151 150 159'),
        line(
          ink,
          7,
          'M36 246C14 216 42 210 30 192q-6 -7 -13 0M164 246C186 216 158 210 170 192q6 -7 13 0',
        ),
        fill(ink, 'M28 232Q100 246 172 232Q166 274 132 274H68Q34 274 28 232Z'),
        fill(
          main,
          repeat(shields, (index) => circle(shieldX(index), 248, 9.5)),
        ),
        fill(
          second,
          repeat(shields, (index) => circle(shieldX(index), 248, 3.5)),
        ),
      ),
      moving(
        { seconds: 2, from: { x: 4 }, to: { x: -12 } },
        fill(second, `M-20 276${repeat(12, () => 'q10 -12 20 0')}V310H-20Z`),
      ),
    ]
  },
}

/** A very old vase in a museum. */
const amphora: Drawing = {
  top: 138,
  draw: ([, , main, second], random) => {
    const pattern = [
      `M57 217${repeat(6, () => 'l7 -16l7 16')}`,
      `M58 208${repeat(3, () => 'q7 -18 14 0t14 0')}`,
      repeat(6, (index) => circle(65 + index * 14, 208, 4)),
    ][below(random, 3)]
    const hasCrack = random() < 0.5
    const leaves = 3 + below(random, 3)
    return [
      fill(second, box(34, 276, 132, 30)),
      moving(
        {
          seconds: 2.6,
          from: { turn: -4 },
          to: { turn: 4 },
          around: [100, 276],
        },
        line(
          main,
          7,
          'M84 160Q52 150 52 178Q52 190 66 194M116 160Q148 150 148 178Q148 190 134 194',
        ),
        fill(
          main,
          box(74, 142, 52, 9),
          'M84 150H116V166Q146 176 146 206Q146 238 110 264V268H126V276H74V268H90V264Q54 238 54 206Q54 176 84 166Z',
        ),
        fill(
          second,
          'M55 194H145Q147 208 143 222H57Q53 208 55 194Z',
          repeat(leaves, (index) =>
            leaf(100, 270, (index - (leaves - 1) / 2) * 21, 36, 4.5),
          ),
        ),
        line(
          second,
          2.4,
          'M86 158H108M66 185H134M64 230H136',
          hasCrack ? 'M114 152l-6 8l8 6l-5 8l7 9' : 'M108 158H114',
        ),
        line(main, 3.4, pattern ?? ''),
      ),
    ]
  },
}

/** A shield in front of two spears. */
const shield: Drawing = {
  top: 136,
  draw: ([, ink, main, second], random) => {
    const sign = below(random, 3)
    const emblem = (x: number, y: number, size: number) =>
      [
        star(x, y, size),
        moon(x, y, size * 0.85),
        `M${x} ${y - size}l${size * 0.75} ${size}l${size * -0.75} ${size}l${size * -0.75} ${-size}Z`,
      ][sign] ?? ''
    // Where the second colour lies, and the signs on both colours.
    const field = [
      {
        area: 'M100 157Q124 163 148 157V212H100ZM52 212H100V280Q52 254 52 212Z',
        onMain: emblem(76, 186, 15) + emblem(121, 235, 15),
        onSecond: emblem(124, 186, 15) + emblem(79, 235, 15),
      },
      {
        area: 'M55 233L100 194L145 233Q142 243 135 252L100 223L65 252Q58 243 55 233Z',
        onMain:
          emblem(76, 184, 15) + emblem(124, 184, 15) + emblem(100, 253, 14),
        onSecond:
          circle(75, 227, 4) + circle(100, 208, 4) + circle(125, 227, 4),
      },
      {
        area: 'M52 156Q76 163 100 157Q124 163 148 156V180H52Z',
        onMain: emblem(100, 224, 32),
        onSecond: repeat(3, (index) => circle(74 + index * 26, 171, 4.5)),
      },
    ][below(random, 3)]
    return [
      ...([-1, 1] as const).map((side) =>
        moving(
          { seconds: 2.4, to: { turn: side * 5 }, around: [100, 226] },
          line(ink, 4.5, `M${100 - side * 66} 296L${100 + side * 60} 162`),
          fill(ink, leaf(100 + side * 58, 164, side * 43, 28, 8)),
        ),
      ),
      fill(
        ink,
        'M44 148Q72 156 100 148Q128 156 156 148V208Q156 262 100 290Q44 262 44 208Z',
      ),
      fill(
        main,
        'M52 157Q76 163 100 157Q124 163 148 157V208Q148 254 100 280Q52 254 52 208Z',
      ),
      fill(second, field?.area ?? '', field?.onMain ?? ''),
      fill(main, field?.onSecond ?? ''),
    ]
  },
}

// ----------------------------------------------------------- biography

/** Two sides of one person. */
const profile: Drawing = {
  top: 132,
  draw: ([, ink, main, second], random) => {
    const side = random() < 0.5 ? 1 : -1
    const hasTie = random() < 0.5
    return [
      moving(
        { seconds: 4, to: { x: side * -16 } },
        fill(second, circle(100, 198, 62)),
      ),
      fill(
        main,
        circle(100 + side * 4, 194, 33),
        'M38 304q4 -66 66 -66t66 66Z',
      ),
      moving(
        { seconds: 4, to: { x: side * 5 } },
        fill(
          ink,
          `M${100 + side * 4} 161a33 33 0 0 ${side > 0 ? 1 : 0} 0 66q${side * -15} -33 0 -66Z`,
        ),
      ),
      fill(
        second,
        hasTie
          ? 'M104 250L82 240V262L104 252L126 262V240Z'
          : repeat(3, (index) => circle(104, 256 + index * 16, 3.6)),
      ),
    ]
  },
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
    const bend = 20 + 2 * below(random, 11)
    const hasHat = random() < 0.5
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
        hasHat ? 'M136 165h28v-4h-6v-9h-16v9h-6Z' : circle(158, 161, 5),
        'M130 196q2 -16 20 -16t20 16q-20 12 -40 0Z',
      ),
    ]
  },
}

/** Glasses on a pile of books. They still show what somebody saw. */
const spectacles: Drawing = {
  top: 154,
  draw: ([back, ink, main, second], random) => {
    const sunX = random() * 16 - 8
    const hasPeaks = random() < 0.5
    const books = [0, 1, 2].map((index) => ({
      x: 26 + random() * 16,
      y: 229 + index * 24,
      width: 124 + random() * 18,
    }))
    const land = (x: number) =>
      `M${x - 30} 200${hasPeaks ? 'l15 -14l11 9l15 -17l19 22' : 'q30 -20 60 0'}A31 31 0 0 1 ${x - 30} 200Z`
    return [
      ...books.map(({ x, y, width }, index) =>
        fill([main, second, main][index] ?? main, box(x, y, width, 23)),
      ),
      fill(
        back,
        ...books.map(({ x, y, width }) => box(x + width - 12, y + 4, 12, 15)),
      ),
      fill(second, circle(62, 192, 31), circle(138, 192, 31)),
      moving(
        { seconds: 4, from: { x: -7, y: 4 }, to: { x: 7, y: -4 } },
        fill(main, circle(62 + sunX, 184, 10), circle(138 + sunX, 184, 10)),
      ),
      fill(ink, land(62), land(138)),
      line(
        ink,
        6,
        circle(62, 192, 32),
        circle(138, 192, 32),
        'M94 188q6 -7 12 0M30 188L14 180M170 188L186 180',
      ),
    ]
  },
}

/** Somebody has come home: a hat, a coat and a walking stick. */
const cloakroom: Drawing = {
  top: 134,
  draw: ([back, ink, main, second], random) => {
    const isTopHat = random() < 0.5
    const side = random() < 0.5 ? 1 : -1
    const buttons = 2 + below(random, 3)
    const stick = 100 + side * 64
    return [
      fill(second, box(10, 178, 180, 9)),
      moving(
        {
          seconds: 1.8,
          from: { turn: -3 },
          to: { turn: 3 },
          around: [stick, 178],
        },
        line(
          ink,
          6,
          `M${stick - side * 9} 190v-4a10 11 0 0 ${side > 0 ? 1 : 0} ${side * 20} 0V292`,
        ),
      ),
      fill(
        main,
        'M100 184Q68 188 60 208L46 274H65L73 240L66 306H134L127 240L135 274H154L140 208Q132 188 100 184Z',
      ),
      fill(back, 'M88 186L100 226L112 186Q100 183 88 186Z'),
      fill(second, 'M88 185L100 232L78 208Z', 'M112 185L100 232L122 208Z'),
      line(ink, 2, 'M100 232V306M74 266h14M126 266h-14'),
      line(
        ink,
        5,
        repeat(buttons, (index) => dot(108, 240 + index * 12)),
      ),
      moving(
        { seconds: 2.6, to: { y: -5, turn: -5 }, around: [100, 176] },
        fill(
          ink,
          isTopHat
            ? 'M77 172L74 143H126L123 172Z'
            : 'M73 172Q73 143 100 143Q127 143 127 172Z',
          'M56 170Q100 178 144 170Q142 180 126 180H74Q58 180 56 170Z',
        ),
        fill(second, box(isTopHat ? 77 : 74, 163, isTopHat ? 46 : 52, 8)),
      ),
    ]
  },
}

/** The years of a tree, and a new branch. */
const yearRings: Drawing = {
  top: 138,
  draw: ([, ink, main, second], random) => {
    const side = random() < 0.5 ? 1 : -1
    const rings = 4 + below(random, 3)
    const chosen = 1 + below(random, rings - 2)
    const x = 100 - side * 12
    const twig = x + side * 54
    const ring = (index: number) => {
      const size = (index + 0.55) / rings
      return oval(x - side * (1 - size) * 9, 240, 66 * size, 27 * size)
    }
    return [
      fill(
        main,
        `M${x - 68} 240Q${x - 66} 284 ${x - 86} 306H${x + 86}Q${x + 66} 284 ${x + 68} 240Z`,
      ),
      line(
        ink,
        2.4,
        `M${x - 44} 276v18M${x - 16} 280v12M${x + 14} 278v20M${x + 42} 274v14`,
      ),
      fill(second, oval(x, 240, 68, 28)),
      line(
        ink,
        2,
        repeat(rings, (index) => (index === chosen ? '' : ring(index))),
      ),
      line(main, 5, ring(chosen)),
      moving(
        {
          seconds: 2.4,
          from: { turn: -4 },
          to: { turn: 5 },
          around: [twig, 236],
        },
        line(
          ink,
          4,
          `M${twig} 238Q${twig - side * 8} 200 ${twig + side * 4} 166`,
        ),
        fill(
          main,
          leaf(twig + side * 3, 170, side * 6, 28, 9),
          leaf(twig - side * 2, 192, side * 58, 32, 10),
          leaf(twig - side * 3, 186, side * -52, 34, 10),
          leaf(twig - side * 3, 214, side * -62, 30, 9),
        ),
      ),
    ]
  },
}

// ------------------------------------------------ science and nature

/** A tree that grows by one rule. */
const tree: Drawing = {
  top: 138,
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
    grow(100, 302, 0, 46, 5)
    return [
      moving(
        { seconds: 2.6, to: { turn: 2.5 }, around: [100, 300] },
        ...branches.map((d, left) => line(main, left * 0.9 + 0.5, d)),
        line(second, 5.2, berries),
      ),
    ]
  },
}

/** A butterfly that opens its wings. */
const butterfly: Drawing = {
  top: 138,
  draw: ([back, ink, main, second], random) => {
    const spot = 7 + random() * 5
    const hasRings = random() < 0.5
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
        ...(hasRings
          ? [fill(back, circle(x(56), 172, spot * 0.45), circle(x(36), 250, 3))]
          : []),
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

/** A fern with a ladybird, and a young fern that is still rolled up. */
const fern: Drawing = {
  top: 136,
  draw: ([back, ink, main, second], random) => {
    const tipX = 104 + below(random, 19)
    // A point of the stem, and the direction in which it grows there.
    const stem = (part: number) => {
      const rest = 1 - part
      const x = rest * rest * 88 + 2 * rest * part * 54 + part * part * tipX
      const y = rest * rest * 306 + 2 * rest * part * 196 + part * part * 156
      const right = rest * (54 - 88) + part * (tipX - 54)
      const up = rest * (306 - 196) + part * (196 - 156)
      return { x, y, angle: (Math.atan2(right, up) * 180) / Math.PI }
    }
    const guest = stem(0.3 + random() * 0.4)
    return [
      moving(
        {
          seconds: 2.8,
          from: { turn: -2 },
          to: { turn: 4 },
          around: [88, 304],
        },
        fill(
          main,
          repeat(12, (index) => {
            const part = 0.14 + index * 0.068
            const { x, y, angle } = stem(part)
            return (
              leaf(x, y, angle - 66, 14 + (1 - part) * 42, 6) +
              leaf(x, y, angle + 62, 5 + (1 - part) * 50, 6)
            )
          }),
        ),
        line(
          ink,
          3.4,
          `M88 306Q54 196 ${tipX} 156c16 -8 24 12 10 15q-9 0 -7 -8`,
        ),
        fill(second, circle(guest.x, guest.y, 7)),
        fill(ink, circle(guest.x + 3, guest.y - 7, 3.4)),
        fill(
          back,
          circle(guest.x - 3, guest.y, 1.6),
          circle(guest.x + 3, guest.y + 1, 1.6),
        ),
      ),
      moving(
        {
          seconds: 2.2,
          from: { turn: 3 },
          to: { turn: -4 },
          around: [150, 304],
        },
        line(
          second,
          6.5,
          'M154 306C154 276 140 268 140 246A22 22 0 0 1 184 246A17 17 0 0 1 150 246A12 12 0 0 1 174 246A7 7 0 0 1 160 246',
        ),
      ),
    ]
  },
}

/** A shell cut in two: every room is a little bigger than the one before. */
const nautilus: Drawing = {
  top: 138,
  draw: ([back, ink, main, second], random) => {
    const start = 98 + random() * 14
    const lit = 1 + below(random, 8)
    const on = (angle: number, part: number) =>
      at(80, 226, start + angle, 102 * 3 ** (angle / 360) * part)
    const along = (from: number, to: number, part: number) =>
      Array.from({ length: 6 }, (_, index) =>
        on(from + ((to - from) * index) / 5, part),
      ).join('L')
    // The rooms lie between this turn of the shell and the one before it.
    const room = (index: number) => {
      const [from, to] = [-70 - index * 23, -89 - index * 23]
      const middle = (from + to) / 2
      return `M${on(from, 0.92)}Q${on(middle, 0.945)} ${on(to, 0.92)}Q${on(to + 6, 0.65)} ${on(to, 0.38)}L${on(from, 0.38)}Q${on(from + 6, 0.65)} ${on(from, 0.92)}Z`
    }
    return [
      line(
        ink,
        3,
        repeat(12, () => dot(16 + random() * 168, 284 + random() * 10)),
      ),
      moving(
        {
          seconds: 3.6,
          from: { turn: -4 },
          to: { turn: 5 },
          around: [80, 226],
        },
        fill(
          main,
          `M${[0, -60, -120, -180, -240, -300].map((angle) => along(angle, angle - 60, 1)).join('L')}Z`,
        ),
        fill(
          back,
          repeat(16, (index) => (index === lit ? '' : room(index))),
        ),
        fill(
          second,
          `M${along(-3, -66, 0.92)}L${along(-66, -3, 0.38)}Z`,
          room(lit),
          circle(80, 226, 6),
        ),
      ),
    ]
  },
}

/** A microscope that looks at a leaf, a drop or a stone. */
const microscope: Drawing = {
  top: 132,
  draw: ([back, ink, main, second], random) => {
    const thing = below(random, 3)
    const isBig = random() < 0.5
    const part = (x: number, y: number, width: number, height: number) =>
      polygon(
        [
          [x, y],
          [x + width, y],
          [x + width, y + height],
          [x, y + height],
        ],
        -24,
        [98, 196],
      )
    return [
      line(main, 15, 'M126 282C180 262 178 188 112 182'),
      fill(
        ink,
        'M40 292Q40 278 54 278H152Q166 278 166 292Z',
        box(44, 246, 116, 8),
      ),
      fill(
        second,
        [
          leaf(74, 243, 90, 38, 9),
          'M78 246Q80 234 93 234Q106 234 108 246Z',
          'M80 246L86 234L98 232L106 246Z',
        ][thing] ?? '',
        box(86, 254, 14, 6),
        circle(142, 202, isBig ? 14 : 11),
      ),
      fill(back, circle(142, 202, isBig ? 6 : 4)),
      moving(
        { seconds: 2, from: { x: -3, y: -7 }, to: { x: 0, y: 1 } },
        fill(main, part(82, 152, 32, 62)),
        fill(ink, part(79, 144, 38, 10), part(88, 212, 20, 13)),
        fill(second, part(82, 178, 32, 9)),
      ),
    ]
  },
}

/** A heron waits in the water. */
const heron: Drawing = {
  top: 138,
  draw: ([, ink, main, second], random) => {
    const isOnOneLeg = random() < 0.5
    const reeds = 2 + below(random, 2)
    const lean = below(random, 9)
    return [
      ...Array.from({ length: reeds }, (_, index) => {
        const x = 182 - index * 15
        const height = 164 + index * 16 + lean
        return moving(
          {
            seconds: 2 + index * 0.4,
            from: { turn: -3 },
            to: { turn: 4 },
            around: [x, 290],
          },
          line(second, 3, `M${x} 290V${height}`),
          line(second, 9, `M${x} ${height + 6}v24`),
        )
      }),
      line(
        ink,
        3.4,
        isOnOneLeg
          ? 'M112 240V286M124 240L132 262L114 264'
          : 'M106 240V286M122 240L126 262L120 286',
      ),
      fill(
        main,
        'M82 214Q84 196 106 200Q136 206 168 250Q128 256 102 246Q80 236 82 214Z',
      ),
      fill(second, 'M106 212Q132 214 160 246Q126 246 110 232Q102 222 106 212Z'),
      moving(
        { seconds: 3, from: { turn: -3 }, to: { turn: 7 }, around: [92, 214] },
        fill(ink, 'M56 153L18 164L56 167Z'),
        line(main, 9, 'M66 160C92 160 86 178 76 188C66 200 80 212 92 214'),
        fill(main, oval(62, 159, 13, 8)),
        line(ink, 3, 'M64 154Q80 148 92 156'),
        fill(ink, circle(59, 158, 2)),
      ),
      line(second, 3, 'M24 288H176M44 297H120M140 297H164'),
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

/** A flower of many petals, as in a church window or a mandala. */
const rosette: Drawing = {
  top: 132,
  draw: ([back, , main, second], random) => {
    const petals = 5 + below(random, 4)
    const isOpen = random() < 0.5
    return [
      line(main, 5, circle(100, 210, 72)),
      moving(
        { seconds: 8, to: { turn: 60 }, around: [100, 210] },
        ...[main, second].map((colour, half) =>
          fill(
            colour,
            repeat(petals, (index) => {
              const angle = ((index + half / 2) * 360) / petals
              const [x, y] = at(100, 210, angle, 8).split(' ').map(Number)
              return leaf(x ?? 0, y ?? 0, angle, 56, 84 / petals)
            }),
          ),
        ),
      ),
      fill(main, circle(100, 210, isOpen ? 17 : 13)),
      ...(isOpen ? [fill(back, circle(100, 210, 9))] : []),
    ]
  },
}

/** Small lights in the dark. Sometimes one of them is not lit yet. */
const candles: Drawing = {
  top: 136,
  draw: ([, ink, main, second], random) => {
    const tops = [214, 194, 178, 200, 220].map((y) => y + below(random, 13))
    const dark = below(random, 9)
    const lit = tops
      .map((y, index) => ({ x: 28 + index * 36, y, index }))
      .filter(({ index }) => index !== dark)
    return [
      moving(
        { seconds: 2.2, from: { opacity: 0.14 }, to: { opacity: 0.3 } },
        fill(main, ...lit.map(({ x, y }) => circle(x, y - 16, 24))),
      ),
      line(ink, 2.4, ...tops.map((y, index) => `M${28 + index * 36} ${y}v-7`)),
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
      ...lit.map(({ x, y, index }) =>
        moving(
          {
            seconds: 0.5 + (index % 3) * 0.13,
            from: { turn: -5 },
            to: { turn: 6, grow: 1.1 },
            around: [x, y],
          },
          fill(main, leaf(x, y - 1, 0, 30, 9)),
        ),
      ),
    ]
  },
}

/** Coloured glass, and its light on the floor. */
const colouredWindow: Drawing = {
  top: 134,
  draw: ([back, ink, main, second], random) => {
    const first = below(random, 3)
    const side = random() < 0.5 ? 1 : -1
    const glass = ['', '', '']
    const put = (colour: number, outline: string) => {
      glass[(first + colour) % 3] += outline
    }
    // Two rows of three, and an arch in two halves around a round window.
    for (const place of [0, 1, 2, 3, 4, 5]) {
      const row = Math.floor(place / 3)
      put(place + row, box(48 + (place % 3) * 35, 206 + row * 29, 35, 29))
    }
    put(1, 'M48 206Q48 162 100 139V206Z')
    put(2, 'M153 206Q153 162 100 139V206Z')
    const paints = [main, second, ink]
    return [
      ...paints.map((paint, index) => fill(paint, glass[index] ?? '')),
      {
        ...fill(paints[first] ?? main, circle(100, 190, 21)),
        stroke: back,
        width: 4,
      },
      line(
        back,
        4,
        'M48 208H80M121 208H153M48 235H153M83 208V263M118 208V263M100 140V168',
      ),
      fill(back, star(100, 190, 14, 8)),
      line(main, 6, 'M48 265V206Q48 162 100 138Q153 162 153 206V265Z'),
      moving(
        { seconds: 3, from: { opacity: 0.25 }, to: { opacity: 0.7 } },
        ...[0, 1, 2].map((index) =>
          fill(
            paints[(first + index + 1) % 3] ?? main,
            `M${51 + index * 35 + side * 10} 275h29l${side * 14} 20h-29Z`,
          ),
        ),
      ),
    ]
  },
}

/** A white bird with a small branch. */
const dove: Drawing = {
  top: 134,
  draw: ([back, ink, main, second], random) => {
    const [, white] = darkFirst(back, ink)
    const [sky, green] = darkFirst(main, second)
    const leaves = 2 + below(random, 3)
    const sunX = 92 + random() * 24
    return [
      fill(sky, circle(sunX, 212, 72)),
      moving(
        {
          seconds: 1.1,
          from: { turn: -6 },
          to: { turn: 10 },
          around: [100, 216],
        },
        fill(
          white,
          'M94 218Q104 176 160 156Q156 172 146 180Q154 180 158 178Q150 196 136 202Q142 204 146 202Q132 226 112 228Z',
        ),
      ),
      fill(
        white,
        'M36 210Q44 194 60 200Q74 208 92 208Q124 208 142 226L178 222L168 236L176 250L142 244Q112 262 82 248Q58 236 50 216Z',
      ),
      moving(
        {
          seconds: 1.1,
          from: { turn: 6 },
          to: { turn: -8 },
          around: [100, 214],
        },
        fill(
          white,
          'M112 216Q112 170 72 144Q68 160 74 170Q66 168 62 164Q64 184 74 192Q68 192 64 190Q72 212 92 222Z',
        ),
      ),
      fill(sky, circle(52, 207, 2.4)),
      line(green, 2.6, 'M37 210Q30 226 34 246'),
      fill(
        green,
        repeat(leaves, (index) =>
          leaf(33, 220 + index * 8, index % 2 ? 60 : -60, 17, 5),
        ),
      ),
    ]
  },
}

/** A bell that everybody hears. */
const bell: Drawing = {
  top: 134,
  draw: ([, ink, main, second], random) => {
    const birds = below(random, 3)
    const hasStars = random() < 0.5
    return [
      fill(
        second,
        box(12, 152, 176, 9),
        box(20, 152, 8, 150),
        box(172, 152, 8, 150),
      ),
      ...Array.from({ length: birds }, (_, index) => {
        const x = index ? 146 : 50
        return fill(
          ink,
          `M${x} 152q-12 -2 -9 -12q4 -6 9 -2l10 6l8 -2q-4 10 -18 10Z`,
        )
      }),
      moving(
        {
          seconds: 1.3,
          from: { turn: -11 },
          to: { turn: 11 },
          around: [100, 156],
        },
        moving(
          {
            seconds: 1.3,
            from: { turn: 9 },
            to: { turn: -9 },
            around: [100, 180],
          },
          fill(ink, circle(100, 272, 10)),
        ),
        fill(ink, box(90, 150, 20, 18)),
        fill(
          main,
          'M100 164Q72 166 71 202Q70 238 50 256V267H150V256Q130 238 129 202Q128 166 100 164Z',
        ),
        line(second, 4, 'M62 246H138M73 192H127'),
        fill(
          second,
          repeat(3, (index) =>
            hasStars
              ? star(80 + index * 20, 219, 9)
              : leaf(80 + index * 20, 231, 0, 24, 6),
          ),
        ),
      ),
    ]
  },
}

/** Beads for counting prayers. Many religions have them. */
const beads: Drawing = {
  top: 130,
  draw: ([, ink, main, second], random) => {
    const every = 3 + below(random, 3)
    const size = 12.5 + below(random, 2) * 1.5
    // Two straight sides that come down from the nail, and a round end.
    const round = Array.from({ length: 12 }, (_, index) =>
      at(100, 212, 73 + index * 19.5, 44),
    )
    const sides = [1, 2, 3, 4].flatMap((step) => [
      `${100 + step * 8.8} ${138 + step * 11.9}`,
      `${100 - step * 8.8} ${138 + step * 11.9}`,
    ])
    const beadsOn = (places: string[], isSpecial: boolean) =>
      places
        .filter((_, index) => (index % every === 1) === isSpecial)
        .map((place) => `M${place}h0`)
    return [
      moving(
        {
          seconds: 2.4,
          from: { turn: -6 },
          to: { turn: 6 },
          around: [100, 138],
        },
        line(ink, 2, 'M100 138L135 186A44 44 0 1 1 65 186Z'),
        line(main, size, ...beadsOn(sides, false), ...beadsOn(round, false)),
        line(second, size, ...beadsOn(sides, true), ...beadsOn(round, true)),
        line(
          second,
          5,
          repeat(5, (index) => `M100 266L${88 + index * 6} 291`),
        ),
        fill(ink, circle(100, 258, 11)),
      ),
      fill(ink, circle(100, 137, 6)),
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
  top: 148,
  draw: ([, , main, second], random) => {
    // The marks of the beginning or of the end.
    const isEnd = random() < 0.5
    const isUp = random() < 0.5
    return [main, second].map((colour, index) => {
      const way = (index === 0) === isUp ? -14 : 14
      const place = isEnd ? {} : { turn: 180 }
      return moving(
        {
          seconds: 2.4,
          from: { ...place, y: isEnd ? 0 : -2 },
          to: { ...place, y: way },
          around: [100, 214],
        },
        fill(
          colour,
          `M${62 + index * 76} 172a28 28 0 1 0 6 52q-3 28 -28 40q52 -14 50 -66a28 28 0 0 0 -28 -26Z`,
        ),
      )
    })
  },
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
        farFrom(second, back, ink),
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

/** The newspaper of today, and the one of yesterday under it. */
const newspaper: Drawing = {
  top: 134,
  draw: ([, , main, second], random) => {
    const isLeft = random() < 0.5
    const hasSun = random() < 0.5
    const pictureX = isLeft ? 54 : 96
    const textX = isLeft ? 114 : 54
    const paper = '#fffdf6'
    const print = '#23302f'
    return [
      moving(
        { seconds: 3, from: { turn: 6 }, to: { turn: 10 }, around: [100, 220] },
        fill(second, box(42, 150, 116, 138)),
      ),
      moving(
        {
          seconds: 3,
          from: { turn: -3 },
          to: { turn: -6 },
          around: [100, 220],
        },
        fill(paper, box(42, 150, 116, 138)),
        line(print, 9, `M58 166h${50 + below(random, 27)}`),
        line(
          print,
          2.4,
          'M54 178H146',
          repeat(
            5,
            (row) => `M${textX} ${188 + row * 9}h${row === 4 ? 16 : 32}`,
          ),
          repeat(3, (column) =>
            repeat(
              5,
              (row) =>
                `M${54 + column * 34} ${242 + row * 9}h${row === 4 ? 14 : 24}`,
            ),
          ),
        ),
        fill(main, box(pictureX, 186, 50, 42)),
        fill(
          paper,
          hasSun ? circle(pictureX + 34, 200, 7) : moon(pictureX + 34, 200, 7),
          `M${pictureX} 228l18 -22l12 12l8 -8l12 18Z`,
        ),
        { ...fill(print, box(42, 233, 116, 55)), opacity: 0.09 },
      ),
    ]
  },
}

/** Coffee on a pile of magazines. */
const coffee: Drawing = {
  top: 136,
  draw: ([back, ink, main, second], random) => {
    const side = random() < 0.5 ? 1 : -1
    const pattern = below(random, 3)
    const steam = 2 + below(random, 2)
    return [
      ...Array.from({ length: steam }, (_, index) =>
        moving(
          {
            seconds: 1.8 + index * 0.4,
            from: { y: 5, opacity: 0.35 },
            to: { y: -5, opacity: 0.9 },
          },
          line(
            ink,
            4,
            `M${100 + (index - (steam - 1) / 2) * 20} 190q-8 -10 0 -20t0 -20`,
          ),
        ),
      ),
      line(
        main,
        9,
        `M${100 + side * 40} 214h${side * 14}q${side * 10} 0 ${side * 8} 12t${side * -30} 16`,
      ),
      fill(main, 'M56 202H144Q144 254 116 264H84Q56 254 56 202Z'),
      line(
        back,
        5,
        [
          'M58 222H142M62 236H138',
          repeat(5, (index) => dot(68 + index * 16, 224 + (index % 2) * 10)),
          'M60 226q10 -10 20 0t20 0t20 0t20 0',
        ][pattern] ?? '',
      ),
      fill(second, 'M36 262H164Q160 273 144 273H56Q40 273 36 262Z'),
      fill(main, box(28, 274, 140, 11)),
      fill(ink, box(36, 286, 136, 14)),
      fill(back, box(28, 278, 9, 3), box(163, 291, 9, 4)),
    ]
  },
}

/** A lamp on a desk, late in the evening. */
const deskLamp: Drawing = {
  top: 150,
  draw: ([, ink, main, second], random) => {
    const pages = 2 + below(random, 4)
    const hasMug = random() < 0.5
    return [
      moving(
        { seconds: 2.6, from: { opacity: 0.28 }, to: { opacity: 0.5 } },
        fill(main, 'M52 192L96 214L118 288H6Z'),
      ),
      line(ink, 5, 'M152 280L172 216L108 164'),
      fill(
        ink,
        circle(172, 216, 6),
        'M124 288Q126 276 152 276Q178 276 180 288Z',
        repeat(pages, (index) =>
          box(26 + (index % 2) * 4, 281 - index * 6, 48, 4),
        ),
        hasMug
          ? box(88, 266, 18, 20)
          : circle(88, 279, 7) + circle(105, 281, 5),
      ),
      ...(hasMug ? [line(ink, 3, 'M93 264l-3 -16M100 264l5 -18')] : []),
      fill(
        main,
        'M100 152Q116 152 116 168L102 220L44 192L84 158Q90 152 100 152Z',
      ),
      fill(second, box(0, 286, 200, 20)),
    ]
  },
}

/** A pencil finds its way out of a tangle. */
const pencil: Drawing = {
  top: 134,
  draw: ([back, ink, main, second], random) => {
    const turns = 4 + below(random, 3)
    const tangle = repeat(turns, () =>
      oval(
        50 + random() * 12,
        220 + random() * 14,
        26 + random() * 10,
        12 + random() * 12,
        random() * 180,
      ),
    )
    // A pencil that stands on its point, then leans to the right.
    const part = (...points: Array<readonly [x: number, y: number]>) =>
      polygon(points, 27, [100, 280])
    return [
      line(second, 3, tangle, 'M36 240C30 282 60 292 100 280'),
      moving(
        { seconds: 1.4, to: { x: 5, y: -4, turn: 4 }, around: [100, 280] },
        fill('#fffdf6', part([100, 280], [84, 246], [116, 246])),
        fill('#23302f', part([100, 280], [95, 269], [105, 269])),
        fill(main, part([84, 246], [84, 158], [116, 158], [116, 246])),
        fill(back, part([98, 246], [98, 158], [101, 158], [101, 246])),
        fill(ink, part([84, 160], [84, 150], [116, 150], [116, 160])),
        fill(second, part([84, 150], [84, 138], [116, 138], [116, 150])),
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
      ['#dc9430', '#2b1405', '#fff0cf', '#9c4a17'],
      ['#c6d8dc', '#1b2f3a', '#b3402c', '#4d7384'],
      ['#573049', '#fbe8d8', '#eba657', '#34152c'],
    ),
    drawings: [temple, castle, hourglass, longship, amphora, shield],
    shuffle: 3292985,
  },
  biography: {
    font: 'dmSerif',
    size: 13,
    colours: colours(
      ['#efe9fb', '#2a1a4a', '#7a4fd0', '#f2a65a'],
      ['#14424a', '#f3fbf8', '#f2a65a', '#e4572e'],
      ['#ffcf56', '#2a1f0a', '#d1495b', '#1f4e5f'],
      ['#dbe7d4', '#1f3324', '#2f7a63', '#e2844f'],
      ['#b8432f', '#fff3e6', '#ffc978', '#5e1a1c'],
      ['#2b2f5e', '#f6f0ff', '#f29c8a', '#7f8fe0'],
      ['#f6cfc7', '#3b1724', '#a8324a', '#2f6d74'],
    ),
    drawings: [profile, portrait, footprints, spectacles, cloakroom, yearRings],
    shuffle: 924603,
  },
  'science-and-nature': {
    font: 'dmSerif',
    size: 13.5,
    colours: colours(
      ['#f5f1d6', '#173a2a', '#23784f', '#d2552e'],
      ['#12343b', '#eaf7ee', '#7fd1ae', '#f4c95d'],
      ['#dceaf7', '#152c4a', '#2f6bb0', '#ef8354'],
      ['#3b2a57', '#f8f0ff', '#f2a7c3', '#ffd37a'],
      ['#2f6b4a', '#f6fbe9', '#f6cf6b', '#a9dcb0'],
      ['#f0b83f', '#2a1d08', '#1f5c5a', '#c33f2e'],
      ['#f7d3c8', '#3a1b2b', '#b23a55', '#2a7f7b'],
    ),
    drawings: [tree, butterfly, fern, nautilus, microscope, heron],
    shuffle: 1195254,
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
      ['#cfe2ee', '#162f4d', '#2f5f9e', '#d08a2e'],
      ['#e8b04a', '#33190a', '#8c2f2b', '#fff1cc'],
      ['#2a5674', '#f7f4e6', '#ffd489', '#86b7cf'],
    ),
    drawings: [rosette, candles, colouredWindow, dove, bell, beads],
    shuffle: 1378373,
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
      ['#f2c14e', '#2a1f0d', '#b3392b', '#2b4a5e'],
      ['#20304f', '#f3f1e6', '#ff9a6b', '#c9d7ee'],
      ['#cfe0cb', '#1d3328', '#2f7457', '#d9653b'],
    ),
    drawings: [quotation, typewriter, newspaper, coffee, deskLamp, pencil],
    shuffle: 2554923,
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
